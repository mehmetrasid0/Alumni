/**
 * ============================================================================
 * Alumni Tracker — OAuth 2.0 Routes (Google & GitHub Sign-In)
 * ============================================================================
 * Mount Path: /
 * Endpoints:
 *   - GET /api/auth/providers       (Readiness & callback URLs)
 *   - GET /auth/google              (Redirect to Google OAuth 2.0)
 *   - GET /auth/google/callback     (Verify state, link/create user, issue cookie)
 *   - GET /auth/github              (Redirect to GitHub OAuth 2.0)
 *   - GET /auth/github/callback     (Verify state, link/create user, issue cookie)
 * ============================================================================
 */

const express = require('express');
const router = express.Router();
const oauthService = require('../services/oauthService');
const { issueSessionCookie } = require('../middleware/authSession');

router.get('/api/auth/providers', (req, res) => {
  return res.status(200).json({
    success: true,
    providers: oauthService.getProvidersStatus()
  });
});

// ==================== Google OAuth 2.0 ====================
router.get('/auth/google', (req, res) => {
  const status = oauthService.getProvidersStatus().google;
  if (!status.configured) {
    return res.redirect('/login?oauthError=google_not_configured');
  }
  const state = oauthService.issueStateCookie(res, req.query.as);
  const url = oauthService.getGoogleAuthorizeUrl(state);
  return res.redirect(url);
});

router.get('/auth/google/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;
    if (error) {
      return res.redirect(`/login?oauthError=${encodeURIComponent(error)}`);
    }
    if (!code || !oauthService.verifyState(req, state)) {
      return res.redirect('/login?oauthError=invalid_state');
    }

    const profile = await oauthService.exchangeGoogleCode(String(code));
    const { user, created } = await oauthService.findOrCreateUser(profile, oauthService.roleFromState(state));
    await issueSessionCookie(res, user, true);

    return res.redirect(user.userRole === 'admin' ? '/admin' : created ? '/profile?yeni=1' : '/profile');
  } catch (err) {
    console.error('[OAuth Google Callback Error]:', err.message);
    return res.redirect(`/login?oauthError=${encodeURIComponent(err.message || 'google_failed')}`);
  }
});

// ==================== GitHub OAuth 2.0 ====================
router.get('/auth/github', (req, res) => {
  const status = oauthService.getProvidersStatus().github;
  if (!status.configured) {
    return res.redirect('/login?oauthError=github_not_configured');
  }
  const state = oauthService.issueStateCookie(res, req.query.as);
  const url = oauthService.getGitHubAuthorizeUrl(state);
  return res.redirect(url);
});

router.get('/auth/github/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;
    if (error) {
      return res.redirect(`/login?oauthError=${encodeURIComponent(error)}`);
    }
    if (!code || !oauthService.verifyState(req, state)) {
      return res.redirect('/login?oauthError=invalid_state');
    }

    const profile = await oauthService.exchangeGitHubCode(String(code));
    const { user, created } = await oauthService.findOrCreateUser(profile, oauthService.roleFromState(state));
    await issueSessionCookie(res, user, true);

    return res.redirect(user.userRole === 'admin' ? '/admin' : created ? '/profile?yeni=1' : '/profile');
  } catch (err) {
    console.error('[OAuth GitHub Callback Error]:', err.message);
    return res.redirect(`/login?oauthError=${encodeURIComponent(err.message || 'github_failed')}`);
  }
});

module.exports = router;
