/**
 * ============================================================================
 * Alumni Tracker — Signed HttpOnly Session Middleware & Helpers
 * ============================================================================
 * Architectural Layer: MIDDLEWARE (Authentication & Session Context)
 * Specification Reference: DDD.md Section 8
 *
 * Uses Node.js built-in crypto (HMAC-SHA256) to issue and verify signed
 * session tokens stored in an HttpOnly cookie (`alumni_session`), with zero
 * external dependencies.
 * ============================================================================
 */

const crypto = require('crypto');
const db = require('../db');

const COOKIE_NAME = 'alumni_session';

/**
 * Add the Secure attribute when the visitor reached us over HTTPS
 * (directly or via the reverse proxy), so the cookie never travels over plain HTTP.
 */
function secureAttr(res) {
  return res && res.req && res.req.secure ? '; Secure' : '';
}
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const SESSION_SECRET = process.env.SESSION_SECRET || process.env.JWT_SECRET || 'alumni-tracker-iu-ybs-2026-session-secret';

function base64UrlEncode(str) {
  return Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  let padded = str.replace(/-/g, '+').replace(/_/g, '/');
  while (padded.length % 4) padded += '=';
  return Buffer.from(padded, 'base64').toString('utf8');
}

function signPayload(payloadObj) {
  const payloadB64 = base64UrlEncode(JSON.stringify(payloadObj));
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${payloadB64}.${sig}`;
}

/** Short keyed mark of the stored password: a new password ends every session opened with the old one. */
function passwordMark(passwordHash) {
  return crypto.createHmac('sha256', SESSION_SECRET).update(String(passwordHash || '')).digest('hex').slice(0, 16);
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const sigBufA = Buffer.from(providedSig);
  const sigBufB = Buffer.from(expectedSig);
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const decoded = JSON.parse(base64UrlDecode(payloadB64));
    if (!decoded || !decoded.id || !decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch (e) {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  cookieHeader.split(';').forEach((part) => {
    const eqIndex = part.indexOf('=');
    if (eqIndex > -1) {
      const key = part.slice(0, eqIndex).trim();
      const val = part.slice(eqIndex + 1).trim();
      if (key) {
        try {
          cookies[key] = decodeURIComponent(val);
        } catch (e) {
          cookies[key] = val;
        }
      }
    }
  });
  return cookies;
}

/**
 * Middleware: Attaches `req.authUser` when a valid signed token is present
 * either via the `alumni_session` HttpOnly cookie or `Authorization: Bearer <token>`.
 * The role is read from the database on every request, so a demoted or deleted account
 * loses its access at once instead of when the token expires.
 */
async function attachAuthSession(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  let token = cookies[COOKIE_NAME];

  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.slice(7).trim();
  }

  req.authUser = null;
  const session = verifyToken(token);
  if (session) {
    try {
      const { rows } = await db.query('SELECT email, role, password_hash FROM users WHERE id = $1', [session.id]);
      if (rows.length > 0 && session.pw === passwordMark(rows[0].password_hash)) req.authUser = { ...session, email: rows[0].email, userRole: rows[0].role };
    } catch (err) {
      console.error('[attachAuthSession] Session lookup failed:', err.message);
    }
  }
  next();
}

/**
 * Create a signed token payload for a given user DTO.
 */
async function createSessionToken(user, remember = false) {
  const id = user.userId || user.id;
  const { rows } = await db.query('SELECT password_hash FROM users WHERE id = $1', [id]);
  const ttlSeconds = remember ? SESSION_TTL_SECONDS * 7 : SESSION_TTL_SECONDS;
  const token = signPayload({
    id,
    pw: passwordMark(rows[0] && rows[0].password_hash),
    profileId: user.profileId || user.id || null,
    email: user.email,
    userRole: user.userRole || 'alumni',
    name: user.name || user.fullName || 'Alumnus',
    exp: Date.now() + ttlSeconds * 1000
  });
  return { token, ttlSeconds };
}

/**
 * Issue a signed HttpOnly cookie for an authenticated user.
 */
async function issueSessionCookie(res, user, remember = false) {
  const { token, ttlSeconds } = await createSessionToken(user, remember);

  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${ttlSeconds}${secureAttr(res)}`
  );
  return token;
}

/**
 * Clear the `alumni_session` cookie on logout.
 */
function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureAttr(res)}`
  );
}

module.exports = {
  COOKIE_NAME,
  secureAttr,
  attachAuthSession,
  createSessionToken,
  verifyToken,
  issueSessionCookie,
  clearSessionCookie
};
