/**
 * CV files live under public/uploads/resumes but must never be served as plain static files.
 * Only the owner of the file and staff (admin, coordinator) may open them.
 */

const fs = require('fs');
const path = require('path');
const { isStaff } = require('../utils/privacy');

const RESUMES_DIR = path.join(__dirname, '..', 'public', 'uploads', 'resumes');
const RESUME_URL = /^\/uploads\/resumes\/([A-Za-z0-9._-]+\.pdf)$/;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i;

/** Decoded, normalised path, so "/uploads/%72esumes" or "/uploads//resumes" cannot slip past. */
function cleanPath(rawPath) {
  try {
    return path.posix.normalize(decodeURIComponent(rawPath).replace(/\\/g, '/'));
  } catch (_) {
    return null;
  }
}

/** Under /uploads only profile photos are public; everything else goes through the guard. */
function isPrivateUpload(rawPath) {
  const clean = cleanPath(rawPath);
  if (clean === null) return true;
  const lower = clean.toLowerCase();
  return lower.startsWith('/uploads') && !lower.startsWith('/uploads/avatars/');
}

/** Files are named "<user id>-<random>.pdf"; older ones start with the first 8 characters of the id. */
function ownsResume(filename, userId) {
  const id = String(userId || '').toLowerCase();
  if (id.length < 8) return false;
  const name = String(filename).toLowerCase();
  return UUID.test(name) ? name.startsWith(`${id}-`) : name.startsWith(`${id.slice(0, 8)}-`);
}

function servePrivateUpload(req, res, next) {
  if (!isPrivateUpload(req.path)) return next();

  const match = RESUME_URL.exec(cleanPath(req.path) || '');
  if (!match || !['GET', 'HEAD'].includes(req.method)) return next();

  if (!req.authUser) {
    return res.redirect(`/login?redirect=${encodeURIComponent(req.originalUrl)}`);
  }

  const file = path.join(RESUMES_DIR, match[1]);
  // Same answer for "not yours" and "does not exist"
  if ((!isStaff(req.authUser) && !ownsResume(match[1], req.authUser.id)) || !fs.existsSync(file)) {
    return next();
  }

  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Disposition', 'inline; filename="cv.pdf"');
  return res.type('application/pdf').sendFile(file);
}

/**
 * Validate the CV link of an application: empty, an http(s) link, or the applicant's own upload.
 */
function normalizeResumeUrl(value, applicantId) {
  const url = String(value || '').trim();
  if (!url) return null;
  const match = RESUME_URL.exec(url);
  const valid = match ? ownsResume(match[1], applicantId) : /^https?:\/\/\S+$/i.test(url);
  if (!valid || url.length > 255) {
    const err = new Error('CV bağlantısı geçersiz. PDF yükleyin ya da http(s) ile başlayan bir bağlantı girin.');
    err.statusCode = 400;
    throw err;
  }
  return url;
}

module.exports = { isPrivateUpload, servePrivateUpload, ownsResume, normalizeResumeUrl };
