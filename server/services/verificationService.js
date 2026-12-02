/**
 * ============================================================================
 * Alumni Tracker — Email Verification Code (OTP) Service
 * ============================================================================
 * Architectural Layer: SERVICE (server/services/verificationService.js)
 *
 * Persists single-use, time-limited 6-digit numeric verification codes in
 * PostgreSQL (`email_verifications` table) with brute-force attempt caps.
 * ============================================================================
 */

const crypto = require('crypto');
const db = require('../db');

const CODE_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;

let tableReady = false;

async function ensureTable() {
  if (tableReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS email_verifications (
      email VARCHAR(255) PRIMARY KEY,
      code VARCHAR(6) NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  tableReady = true;
}

class VerificationService {
  buildKey(email, purpose = 'register') {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPurpose = String(purpose || 'register').trim().toLowerCase();
    return cleanPurpose === 'register' ? cleanEmail : `${cleanPurpose}:${cleanEmail}`;
  }

  /**
   * Generate and persist a 6-digit OTP for the given email & purpose (valid for 10 minutes).
   */
  async issueCode(email, purpose = 'register') {
    await ensureTable();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      throw new Error('Email address is required');
    }

    const storageKey = this.buildKey(normalizedEmail, purpose);
    const code = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000);

    await db.query(
      `INSERT INTO email_verifications (email, code, attempts, expires_at, created_at)
       VALUES ($1, $2, 0, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (email) DO UPDATE
       SET code = EXCLUDED.code,
           attempts = 0,
           expires_at = EXCLUDED.expires_at,
           created_at = CURRENT_TIMESTAMP`,
      [storageKey, code, expiresAt.toISOString()]
    );

    return {
      email: normalizedEmail,
      purpose,
      code,
      expiresAt: expiresAt.toISOString(),
      expiresInSeconds: CODE_TTL_MINUTES * 60
    };
  }

  /**
   * Verify a 6-digit OTP for a specific purpose and consume it on success.
   */
  async verifyAndConsume(email, submittedCode, purpose = 'register') {
    await ensureTable();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const storageKey = this.buildKey(normalizedEmail, purpose);
    const cleanCode = String(submittedCode || '').trim();

    if (!/^\d{6}$/.test(cleanCode)) {
      return { valid: false, reason: 'Doğrulama kodu 6 haneli sayısal olmalıdır.' };
    }

    const res = await db.query(
      `SELECT email, code, attempts, expires_at FROM email_verifications WHERE email = $1`,
      [storageKey]
    );

    if (res.rows.length === 0) {
      return { valid: false, reason: 'Bu e-posta adresi için aktif bir doğrulama kodu bulunamadı. Lütfen yeni kod isteyin.' };
    }

    const row = res.rows[0];
    if (new Date(row.expires_at).getTime() < Date.now()) {
      await db.query(`DELETE FROM email_verifications WHERE email = $1`, [storageKey]);
      return { valid: false, reason: 'Doğrulama kodunun süresi dolmuş. Lütfen yeni kod isteyin.' };
    }

    if (row.attempts >= MAX_ATTEMPTS) {
      await db.query(`DELETE FROM email_verifications WHERE email = $1`, [storageKey]);
      return { valid: false, reason: 'Çok fazla hatalı deneme yapıldı. Lütfen yeni bir doğrulama kodu isteyin.' };
    }

    const bufA = Buffer.from(cleanCode);
    const bufB = Buffer.from(String(row.code));
    const matched = bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);

    if (!matched) {
      await db.query(
        `UPDATE email_verifications SET attempts = attempts + 1 WHERE email = $1`,
        [storageKey]
      );
      const remaining = Math.max(0, MAX_ATTEMPTS - (row.attempts + 1));
      return {
        valid: false,
        reason: remaining > 0
          ? `Doğrulama kodu hatalı. Kalan deneme hakkı: ${remaining}.`
          : 'Doğrulama kodu hatalı ve deneme hakkınız doldu. Lütfen yeni kod isteyin.'
      };
    }

    // Consume single-use verification code
    await db.query(`DELETE FROM email_verifications WHERE email = $1`, [storageKey]);
    return { valid: true };
  }
}

module.exports = new VerificationService();
