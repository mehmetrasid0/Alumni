/**
 * ============================================================================
 * Alumni Tracker — OAuth 2.0 Service (Google & GitHub Sign-In)
 * ============================================================================
 * Architectural Layer: SERVICE (server/services/oauthService.js)
 * Official Docs:
 *   - Google OAuth 2.0 : https://developers.google.com/identity/protocols/oauth2/web-server
 *   - GitHub OAuth Apps: https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
 *
 * Implements standard Authorization Code Flow with CSRF state protection
 * using Node.js built-in `https` and `crypto` (zero external dependencies).
 * ============================================================================
 */

const crypto = require('crypto');
const https = require('https');
const db = require('../db');
const User = require('../models/User');
const mailService = require('./mailService');

const STATE_COOKIE_NAME = 'alumni_oauth_state';
const STATE_SECRET = require('../utils/secret');

function getAppBaseUrl() {
  return String(process.env.APP_BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/+$/, '');
}

function getGoogleConfig() {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const callbackUrl = String(process.env.GOOGLE_CALLBACK_URL || `${getAppBaseUrl()}/auth/google/callback`).trim();
  return {
    provider: 'google',
    clientId,
    clientSecret,
    callbackUrl,
    configured: Boolean(clientId && clientSecret),
    authUrl: '/auth/google'
  };
}

function getGitHubConfig() {
  const clientId = String(process.env.GITHUB_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.GITHUB_CLIENT_SECRET || '').trim();
  const callbackUrl = String(process.env.GITHUB_CALLBACK_URL || `${getAppBaseUrl()}/auth/github/callback`).trim();
  return {
    provider: 'github',
    clientId,
    clientSecret,
    callbackUrl,
    configured: Boolean(clientId && clientSecret),
    authUrl: '/auth/github'
  };
}

function requestHttps(urlStr, options = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const body = options.body || null;
    const headers = {
      'User-Agent': 'Alumni-Tracker-Istanbul-University-YBS/1.0',
      ...(options.headers || {})
    };
    if (body) {
      headers['Content-Length'] = Buffer.byteLength(body);
    }

    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: options.method || 'GET',
        headers,
        timeout: 12000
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

    req.on('timeout', () => req.destroy(new Error('OAuth provider request timed out')));
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function parseCookieHeader(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

class OAuthService {
  getProvidersStatus() {
    const g = getGoogleConfig();
    const gh = getGitHubConfig();
    return {
      google: { configured: g.configured, authUrl: g.authUrl, callbackUrl: g.callbackUrl },
      github: { configured: gh.configured, authUrl: gh.authUrl, callbackUrl: gh.callbackUrl }
    };
  }

  /**
   * Generate CSRF-protected OAuth state nonce and set short-lived HttpOnly cookie.
   */
  issueStateCookie(res, role = 'alumni') {
    // Kayıt sayfasında seçilen hesap türü imzalı değerin içinde gidip gelir: sondaki 's' öğrenci demektir
    const nonce = crypto.randomBytes(24).toString('hex') + (role === 'student' ? 's' : '');
    const sig = crypto.createHmac('sha256', STATE_SECRET).update(nonce).digest('hex');
    const value = `${nonce}.${sig}`;
    res.setHeader(
      'Set-Cookie',
      `${STATE_COOKIE_NAME}=${encodeURIComponent(value)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=600${res.req && res.req.secure ? "; Secure" : ""}`
    );
    return value;
  }

  /**
   * Verify OAuth callback state against signed cookie (constant-time comparison).
   */
  verifyState(req, returnedState) {
    if (!returnedState || typeof returnedState !== 'string') return false;
    const cookies = parseCookieHeader(req.headers.cookie);
    const cookieVal = cookies[STATE_COOKIE_NAME];
    if (!cookieVal) return false;

    const a = Buffer.from(returnedState);
    const b = Buffer.from(cookieVal);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

    const [nonce, sig] = returnedState.split('.');
    if (!nonce || !sig) return false;
    const expected = crypto.createHmac('sha256', STATE_SECRET).update(nonce).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  }

  roleFromState(state) {
    return String(state).split('.')[0].endsWith('s') ? 'student' : 'alumni';
  }

  getGoogleAuthorizeUrl(state) {
    const cfg = getGoogleConfig();
    if (!cfg.configured) return null;
    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: cfg.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
      state
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  getGitHubAuthorizeUrl(state) {
    const cfg = getGitHubConfig();
    if (!cfg.configured) return null;
    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: cfg.callbackUrl,
      scope: 'read:user user:email',
      state
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  /**
   * Exchange Google authorization code for user identity.
   */
  async exchangeGoogleCode(code) {
    const cfg = getGoogleConfig();
    const tokenRes = await requestHttps('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.callbackUrl,
        grant_type: 'authorization_code'
      }).toString()
    });

    if (tokenRes.statusCode < 200 || tokenRes.statusCode >= 300 || !tokenRes.body?.access_token) {
      throw new Error('Google token exchange failed');
    }

    const userRes = await requestHttps('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenRes.body.access_token}` }
    });

    if (userRes.statusCode < 200 || userRes.statusCode >= 300 || !userRes.body?.email) {
      throw new Error('Google userinfo lookup failed');
    }
    // Accounts are linked by e-mail, so only a verified address may be trusted
    if (String(userRes.body.email_verified) !== 'true') {
      throw new Error('Google hesabınızın e-posta adresi doğrulanmamış.');
    }

    return {
      provider: 'google',
      email: String(userRes.body.email).trim().toLowerCase(),
      name: userRes.body.name || userRes.body.email.split('@')[0],
      avatarUrl: userRes.body.picture || null
    };
  }

  /**
   * Exchange GitHub authorization code for user identity (falling back to /user/emails).
   */
  async exchangeGitHubCode(code) {
    const cfg = getGitHubConfig();
    const tokenRes = await requestHttps('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json'
      },
      body: new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        code,
        redirect_uri: cfg.callbackUrl
      }).toString()
    });

    if (tokenRes.statusCode < 200 || tokenRes.statusCode >= 300 || !tokenRes.body?.access_token) {
      throw new Error('GitHub token exchange failed');
    }

    const accessToken = tokenRes.body.access_token;
    const authHeaders = {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json'
    };

    const userRes = await requestHttps('https://api.github.com/user', { headers: authHeaders });
    if (userRes.statusCode < 200 || userRes.statusCode >= 300 || !userRes.body?.login) {
      throw new Error('GitHub user lookup failed');
    }

    // Accounts are linked by e-mail, so only a verified address may be trusted
    let email = null;
    {
      const emailsRes = await requestHttps('https://api.github.com/user/emails', { headers: authHeaders });
      if (Array.isArray(emailsRes.body)) {
        const primary = emailsRes.body.find((e) => e.primary && e.verified) || emailsRes.body.find((e) => e.verified);
        if (primary && primary.email) {
          email = String(primary.email).trim().toLowerCase();
        }
      }
    }

    if (!email) {
      throw new Error('GitHub hesabınızdan doğrulanmış e-posta adresi alınamadı.');
    }

    return {
      provider: 'github',
      email,
      name: userRes.body.name || userRes.body.login,
      avatarUrl: userRes.body.avatar_url || null,
      company: userRes.body.company ? String(userRes.body.company).replace(/^@/, '').trim() : null,
      city: userRes.body.location ? String(userRes.body.location).split(',')[0].trim() : null
    };
  }

  /**
   * Link OAuth profile to existing account (preserving RBAC role) or create a new student or alumni account.
   */
  async findOrCreateUser(oauthProfile, role = 'alumni') {
    let existing = await User.findByEmail(oauthProfile.email);

    if (existing) {
      if (!existing.avatarUrl && oauthProfile.avatarUrl) {
        await db.query(`ALTER TABLE alumni_profiles ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500)`);
        await db.query(
          `UPDATE alumni_profiles SET avatar_url = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2`,
          [oauthProfile.avatarUrl, existing.userId]
        );
        existing = await User.findById(existing.userId);
      }
      return { user: existing, created: false };
    }

    const randomSecretPass = crypto.randomBytes(18).toString('base64');
    const createdUser = await User.create({
      name: oauthProfile.name,
      email: oauthProfile.email,
      password: randomSecretPass,
      userRole: role,
      department: 'Information Systems (YBS)',
      graduationYear: new Date().getFullYear(),
      company: oauthProfile.company || null,
      city: oauthProfile.city || null
    });

    if (oauthProfile.avatarUrl) {
      await db.query(`ALTER TABLE alumni_profiles ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500)`);
      await db.query(
        `UPDATE alumni_profiles SET avatar_url = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2`,
        [oauthProfile.avatarUrl, createdUser.userId]
      );
    }

    mailService.sendWelcomeEmail(createdUser).catch(() => {});
    const hydrated = await User.findById(createdUser.userId);
    return { user: hydrated || createdUser, created: true };
  }
}

module.exports = new OAuthService();
