/**
 * ============================================================================
 * Alumni Tracker — Mailtrap API Mailing Service (Service Layer)
 * ============================================================================
 * Architectural Layer: SERVICE (server/services/mailService.js)
 * Provider: Mailtrap Email API (https://docs.mailtrap.io/api-docs)
 *
 * Supports both Mailtrap REST API environments with zero external dependencies:
 *   1. Sandbox / Testing API : POST https://sandbox.api.mailtrap.io/api/send/{MAILTRAP_INBOX_ID}
 *   2. Live / Sending API    : POST https://send.api.mailtrap.io/api/send
 *
 * Authentication Header:
 *   Authorization: Bearer <MAILTRAP_API_TOKEN>
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const nodemailer = require('nodemailer');
const { roleLabel } = require('../utils/roles');
const { escapeHtml } = require('../utils/html');

const APPLICATION_STATUS = {
  submitted: 'Gönderildi', under_review: 'İnceleniyor', shortlisted: 'Ön elemeyi geçti',
  interview_scheduled: 'Görüşme planlandı', accepted: 'Kabul edildi', rejected: 'Olumsuz', withdrawn: 'Geri çekildi'
};

const logsDir = path.join(__dirname, '..', 'logs');
const mailLogPath = path.join(logsDir, 'mail.logs');

function ensureLogsDir() {
  if (!fs.existsSync(logsDir)) {
    try {
      fs.mkdirSync(logsDir, { recursive: true });
    } catch (_) {}
  }
}

function appendMailLog(entry) {
  ensureLogsDir();
  const line = `[${new Date().toISOString()}] [${entry.status}] provider=${entry.provider || 'mailtrap'} mode=${entry.mode} to=${entry.to} subject="${entry.subject}"${entry.detail ? ` detail="${entry.detail}"` : ''}\n`;
  fs.appendFile(mailLogPath, line, 'utf8', () => {});
}

function getConfig() {
  // Keep printable ASCII only: a pasted token can carry invisible characters that break the HTTP header
  const token = String(process.env.MAILTRAP_API_TOKEN || '').replace(/[^\x21-\x7E]/g, '');
  const inboxId = String(process.env.MAILTRAP_INBOX_ID || '').trim();
  const mode = String(process.env.MAILTRAP_MODE || (inboxId ? 'sandbox' : 'live')).trim().toLowerCase();
  const fromEmail = String(process.env.MAIL_FROM_EMAIL || 'hello@demomailtrap.co').trim();
  const fromName = String(process.env.MAIL_FROM_NAME || 'Alumni Tracker — İÜ YBS').trim();

  const isLive = mode === 'live' || mode === 'production';
  const endpoint = isLive
    ? 'https://send.api.mailtrap.io/api/send'
    : (inboxId ? `https://sandbox.api.mailtrap.io/api/send/${encodeURIComponent(inboxId)}` : 'https://sandbox.api.mailtrap.io/api/send/{MAILTRAP_INBOX_ID}');

  const configured = Boolean(token && (isLive || inboxId));

  return {
    provider: 'mailtrap',
    mode: isLive ? 'live' : 'sandbox',
    token,
    inboxId,
    fromEmail,
    fromName,
    endpoint,
    configured
  };
}

/**
 * Optional SMTP provider (e.g. Gmail with an App Password, Brevo, Mailtrap live SMTP).
 * When SMTP_HOST, SMTP_USER and SMTP_PASS are set it takes precedence over the Mailtrap API.
 */
function getSmtpConfig() {
  const host = String(process.env.SMTP_HOST || '').trim();
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = String(process.env.SMTP_SECURE || (port === 465 ? 'true' : 'false')).toLowerCase() === 'true';
  // Gmail and most SMTP hosts only accept their own account as sender
  const fromEmail = String(process.env.SMTP_FROM_EMAIL || user).trim();
  const fromName = String(process.env.MAIL_FROM_NAME || 'Alumni Tracker — İÜ YBS').trim();
  return { host, user, pass, port, secure, fromEmail, fromName, configured: Boolean(host && user && pass) };
}

let smtpTransport = null;
let smtpTransportKey = '';
function getSmtpTransport(cfg) {
  const key = `${cfg.host}|${cfg.port}|${cfg.secure}|${cfg.user}|${cfg.pass}`;
  if (!smtpTransport || smtpTransportKey !== key) {
    smtpTransport = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });
    smtpTransportKey = key;
  }
  return smtpTransport;
}

function postJsonHttps(urlStr, headers, bodyObj) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const payload = JSON.stringify(bodyObj);

    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          ...headers
        },
        timeout: 10000
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let json = null;
          try { json = raw ? JSON.parse(raw) : null; } catch (_) {}
          resolve({ statusCode: res.statusCode, body: json || raw });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Mailtrap API request timed out after 10s'));
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

class MailtrapMailService {
  /**
   * Inspect active Mailtrap provider configuration without exposing secrets.
   */
  getStatus() {
    const smtp = getSmtpConfig();
    if (smtp.configured) {
      return {
        provider: 'smtp',
        mode: 'live',
        configured: true,
        endpoint: `${smtp.host}:${smtp.port}`,
        from: { email: smtp.fromEmail, name: smtp.fromName },
        hasApiToken: false,
        hasInboxId: false
      };
    }
    const cfg = getConfig();
    return {
      provider: cfg.provider,
      mode: cfg.mode,
      configured: cfg.configured,
      endpoint: cfg.endpoint,
      from: { email: cfg.fromEmail, name: cfg.fromName },
      hasApiToken: Boolean(cfg.token),
      hasInboxId: Boolean(cfg.inboxId)
    };
  }

  /**
   * Send a transactional email via Mailtrap REST API.
   * Falls back safely to audit logging when MAILTRAP_API_TOKEN is not yet configured.
   */
  async sendMail({ to, toName, subject, text, html, category = 'Alumni Tracker' }) {
    const cfg = getConfig();
    const recipients = Array.isArray(to)
      ? to.map((r) => (typeof r === 'string' ? { email: r } : r))
      : [{ email: String(to).trim(), ...(toName ? { name: toName } : {}) }];

    const recipientLabel = recipients.map((r) => r.email).join(', ');

    if (!recipientLabel || !subject) {
      throw new Error('Recipient email (to) and subject are required');
    }

    const smtp = getSmtpConfig();
    if (smtp.configured) {
      try {
        const info = await getSmtpTransport(smtp).sendMail({
          from: { name: smtp.fromName, address: smtp.fromEmail },
          to: recipients.map((r) => (r.name ? { name: r.name, address: r.email } : r.email)),
          subject,
          text: text || '',
          ...(html ? { html } : {})
        });
        appendMailLog({ status: 'SENT_SMTP', provider: 'smtp', mode: 'live', to: recipientLabel, subject });
        console.log(`[SMTP] Sent -> to=${recipientLabel} subject="${subject}"`);
        return { sent: true, skipped: false, provider: 'smtp', mode: 'live', messageId: info && info.messageId };
      } catch (smtpErr) {
        appendMailLog({ status: 'FAILED_SMTP', provider: 'smtp', mode: 'live', to: recipientLabel, subject, detail: smtpErr.message });
        const err = new Error(`SMTP error: ${smtpErr.message}`);
        err.statusCode = 502;
        throw err;
      }
    }

    const payload = {
      from: {
        email: cfg.fromEmail,
        name: cfg.fromName
      },
      to: recipients,
      subject,
      text: text || '',
      ...(html ? { html } : {}),
      category
    };

    if (!cfg.configured) {
      const reason = !cfg.token
        ? 'MAILTRAP_API_TOKEN is not set in environment'
        : 'MAILTRAP_INBOX_ID is required when MAILTRAP_MODE=sandbox';

      appendMailLog({ status: 'SKIPPED_UNCONFIGURED', mode: cfg.mode, to: recipientLabel, subject, detail: reason });
      console.log(`[MAILTRAP] Skipped (${reason}) -> to=${recipientLabel} subject="${subject}"`);
      return {
        sent: false,
        skipped: true,
        provider: 'mailtrap',
        mode: cfg.mode,
        reason,
        payloadPreview: { to: recipients, subject, category }
      };
    }

    const res = await postJsonHttps(
      cfg.endpoint,
      { Authorization: `Bearer ${cfg.token}` },
      payload
    );

    if (res.statusCode >= 200 && res.statusCode < 300) {
      appendMailLog({ status: `SENT_${res.statusCode}`, mode: cfg.mode, to: recipientLabel, subject });
      console.log(`[MAILTRAP] Sent (${cfg.mode}) -> to=${recipientLabel} subject="${subject}"`);
      return {
        sent: true,
        skipped: false,
        provider: 'mailtrap',
        mode: cfg.mode,
        statusCode: res.statusCode,
        response: res.body
      };
    }

    const errDetail = typeof res.body === 'string' ? res.body : JSON.stringify(res.body);
    appendMailLog({ status: `FAILED_${res.statusCode}`, mode: cfg.mode, to: recipientLabel, subject, detail: errDetail });
    const err = new Error(`Mailtrap API error (${res.statusCode}): ${errDetail}`);
    err.statusCode = res.statusCode;
    throw err;
  }

  /**
   * Trigger: POST /api/users/register/send-code
   */
  async sendVerificationCodeEmail(email, code, name = '') {
    const recipientName = name && String(name).trim() ? String(name).trim() : 'Mezun Adayı';
    return this.sendMail({
      to: email,
      toName: recipientName,
      subject: `Alumni Tracker — E-posta Doğrulama Kodunuz: ${code}`,
      text: `Merhaba ${recipientName},\n\nAlumni Tracker (İstanbul Üniversitesi İktisat Fakültesi YBS) kayıt işleminizi tamamlamak için 6 haneli doğrulama kodunuz:\n\n${code}\n\nBu kod 10 dakika boyunca geçerlidir ve tek kullanımlıktır.\n\nAlumni Tracker`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #0A0A0A; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #DFDCD2; border-radius: 14px; background: #F1EFE6;">
          <h2 style="margin-top: 0; color: #2B2924;">E-posta Doğrulama Kodu</h2>
          <p>Merhaba <strong>${escapeHtml(recipientName)}</strong>,</p>
          <p>Alumni Tracker kayıt işleminizi tamamlamak için aşağıdaki 6 haneli doğrulama kodunu kayıt formuna giriniz:</p>
          <div style="background: #2B2924; color: #F8E71C; font-size: 28px; font-weight: 800; letter-spacing: 6px; text-align: center; padding: 16px; border-radius: 12px; margin: 20px 0;">
            ${code}
          </div>
          <p style="font-size: 13px; color: #6E6A61;">Bu kod 10 dakika boyunca geçerlidir ve tek kullanımlıktır.</p>
        </div>
      `,
      category: 'Email Verification'
    });
  }

  /**
   * Trigger: POST /api/users/me/email-code
   */
  async sendEmailChangeCode(email, code, name) {
    return this.sendMail({
      to: email,
      toName: name,
      subject: `Alumni Tracker — Yeni e-posta adresini onayla: ${code}`,
      text: `Merhaba ${name},\n\nAlumni Tracker hesabının e-postasını bu adres yapmak için profil sayfana şu kodu yaz:\n\n${code}\n\nKod 10 dakika geçerli. Bunu sen istemediysen kodu kimseyle paylaşma ve bu e-postayı dikkate alma.\n\nAlumni Tracker`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #0A0A0A; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #DFDCD2; border-radius: 14px; background: #F1EFE6;">
          <h2 style="margin-top: 0; color: #2B2924;">Yeni e-posta adresini onayla</h2>
          <p>Merhaba <strong>${escapeHtml(name)}</strong>,</p>
          <p>Hesabının e-postasını bu adres yapmak için profil sayfana şu kodu yaz:</p>
          <div style="background: #2B2924; color: #F8E71C; font-size: 28px; font-weight: 800; letter-spacing: 6px; text-align: center; padding: 16px; border-radius: 12px; margin: 20px 0;">
            ${code}
          </div>
          <p style="font-size: 13px; color: #6E6A61;">Kod 10 dakika geçerli. Bunu sen istemediysen kodu kimseyle paylaşma ve bu e-postayı dikkate alma.</p>
        </div>
      `,
      category: 'Email Change'
    });
  }

  /**
   * Trigger: POST /api/users/forgot-password
   */
  async sendPasswordResetEmail(email, code, name = '') {
    const recipientName = name && String(name).trim() ? String(name).trim() : 'Kullanıcımız';
    const baseUrl = String(process.env.APP_BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/+$/, '');
    const resetLink = `${baseUrl}/forgot-password?email=${encodeURIComponent(email)}`;
    return this.sendMail({
      to: email,
      toName: recipientName,
      subject: `Alumni Tracker — Şifre Yenileme Kodunuz: ${code}`,
      text: `Merhaba ${recipientName},\n\nAlumni Tracker hesabınız için şifre yenileme talebi aldık. 6 haneli tek kullanımlık yenileme kodunuz:\n\n${code}\n\nŞifre yenileme sayfası: ${resetLink}\nBu kod 10 dakika boyunca geçerlidir. Talebi siz oluşturmadıysanız bu e-postayı dikkate almayınız.\n\nAlumni Tracker`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #0A0A0A; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #DFDCD2; border-radius: 14px; background: #F1EFE6;">
          <h2 style="margin-top: 0; color: #2B2924;">Şifre Yenileme Talebi</h2>
          <p>Merhaba <strong>${escapeHtml(recipientName)}</strong>,</p>
          <p>Hesabınızın şifresini yenilemek için aşağıdaki 6 haneli tek kullanımlık kodu şifre yenileme ekranına giriniz:</p>
          <div style="background: #2B2924; color: #F8E71C; font-size: 28px; font-weight: 800; letter-spacing: 6px; text-align: center; padding: 16px; border-radius: 12px; margin: 20px 0;">
            ${code}
          </div>
          <p><a href="${resetLink}" style="display:inline-block; background:#F8E71C; color:#0A0A0A; padding:10px 18px; border-radius:9999px; font-weight:700; text-decoration:none; border:1px solid #0A0A0A;">Şifre Yenileme Sayfasını Aç</a></p>
          <p style="font-size: 13px; color: #6E6A61;">Bu kod 10 dakika geçerlidir. Eğer bu talebi siz yapmadıysanız e-postayı görmezden gelebilirsiniz.</p>
        </div>
      `,
      category: 'Password Reset'
    });
  }

  /**
   * Trigger: POST /api/users/register
   */
  async sendWelcomeEmail(user) {
    if (!user || !user.email) return null;
    const name = user.name || user.fullName || 'Mezunumuz';
    const role = roleLabel(user.userRole || 'alumni').toLocaleLowerCase('tr');
    return this.sendMail({
      to: user.email,
      toName: name,
      subject: 'Alumni Tracker — Hoş Geldiniz (İstanbul Üniversitesi YBS)',
      text: `Merhaba ${name},\n\nİstanbul Üniversitesi İktisat Fakültesi YBS Alumni Tracker platformunda ${role} hesabınız açıldı.\n\nİyi çalışmalar,\nAlumni Tracker Ekibi`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #0A0A0A; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #DFDCD2; border-radius: 14px; background: #F1EFE6;">
          <h2 style="margin-top: 0; color: #2B2924;">Alumni Tracker — Hoş Geldiniz</h2>
          <p>Merhaba <strong>${escapeHtml(name)}</strong>,</p>
          <p>İstanbul Üniversitesi İktisat Fakültesi — Yönetim Bilişim Sistemleri (YBS) Alumni Tracker platformunda <strong>${role}</strong> hesabınız açıldı.</p>
        </div>
      `,
      category: 'Registration'
    });
  }

  /**
   * Trigger: PUT / PATCH /api/applications/:id
   */
  async sendApplicationStatusEmail(application) {
    if (!application || !application.applicantEmail) return null;
    const name = application.applicantName || 'Aday';
    const jobTitle = application.jobTitle || 'Kariyer İlanı';
    const company = application.companyName || '';
    const status = APPLICATION_STATUS[application.status] || 'Güncellendi'; // the reviewers' notes stay out of this mail
    return this.sendMail({
      to: application.applicantEmail,
      toName: name,
      subject: `Başvuru Durumu Güncellendi: ${jobTitle}`,
      text: `Merhaba ${name},\n\n"${jobTitle}" (${company}) pozisyonu için başvurunuzun durumu "${status}" olarak güncellendi.\n\nAlumni Tracker`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #0A0A0A; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #DFDCD2; border-radius: 14px; background: #F1EFE6;">
          <h2 style="margin-top: 0; color: #2B2924;">Başvuru Durumu Güncellendi</h2>
          <p>Merhaba <strong>${escapeHtml(name)}</strong>,</p>
          <p><strong>${escapeHtml(jobTitle)}</strong> ${company ? `(${escapeHtml(company)})` : ''} ilanı için başvurunuz <strong>${status}</strong> aşamasına alındı.</p>
        </div>
      `,
      category: 'Application Status'
    });
  }

  /**
   * Trigger: PATCH /api/admin/users/:id/role
   */
  async sendRoleChangeEmail(user, newRole) {
    newRole = roleLabel(newRole);
    if (!user || !user.email) return null;
    const name = user.name || user.fullName || user.email;
    return this.sendMail({
      to: user.email,
      toName: name,
      subject: `Alumni Tracker — Hesap Rolünüz Güncellendi (${newRole})`,
      text: `Merhaba ${name},\n\nSistem yöneticisi tarafından Alumni Tracker hesap rolünüz "${newRole}" olarak güncellendi.\n\nAlumni Tracker`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #0A0A0A; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #DFDCD2; border-radius: 14px; background: #F1EFE6;">
          <h2 style="margin-top: 0; color: #2B2924;">Yetki Rolü Güncellemesi</h2>
          <p>Merhaba <strong>${escapeHtml(name)}</strong>,</p>
          <p>Alumni Tracker platformundaki sistem rolünüz yönetici tarafından <strong>${newRole}</strong> olarak tanımlandı.</p>
        </div>
      `,
      category: 'RBAC Audit'
    });
  }
}

module.exports = new MailtrapMailService();
