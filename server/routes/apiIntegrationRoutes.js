/**
 * ============================================================================
 * Alumni Tracker — External API Integrations Routes
 * ============================================================================
 * Base Path: /api/integrations
 * Providers: Cloudinary Upload API, GitHub REST API, OpenStreetMap Nominatim
 * ============================================================================
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const ApiIntegrationController = require('../controllers/ApiIntegrationController');
const { requireAuth } = require('../middleware/authMiddleware');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    const err = new Error('Yalnızca JPG, PNG, WEBP, GIF veya PDF dosyaları yüklenebilir.');
    err.statusCode = 400;
    return cb(err, false);
  }
});

// Unified provider status
router.get('/status', (req, res) => ApiIntegrationController.status(req, res));

// 1. Cloudinary Media & Upload API (Auth required)
router.post('/media/upload', requireAuth, upload.single('file'), (req, res) => ApiIntegrationController.uploadMedia(req, res));

// 2. GitHub REST API (Public lookup + Auth profile sync)
router.get('/github/:username', (req, res) => ApiIntegrationController.getGitHubProfile(req, res));
router.post('/github/sync', requireAuth, (req, res) => ApiIntegrationController.syncGitHubProfile(req, res));

// 4. OpenStreetMap Nominatim Geocoding & Interactive Map Data (Public)
router.get('/geocode', (req, res) => ApiIntegrationController.geocodeLocation(req, res));
router.get('/map-data', (req, res) => ApiIntegrationController.getMapData(req, res));

module.exports = router;
