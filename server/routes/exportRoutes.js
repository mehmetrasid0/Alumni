/**
 * ============================================================================
 * Alumni Tracker — Export Routes (Phase 9: CSV / PDF)
 * ============================================================================
 * Architectural Layer: ROUTES (Dispatches to ExportController)
 * Mounted at: /api/exports
 * Security: requireAuth + requireStaff (admin, coordinator)
 *
 *   GET /api/exports/alumni.csv        GET /api/exports/alumni.pdf
 *   GET /api/exports/applications.csv  GET /api/exports/applications.pdf
 * ============================================================================
 */

const express = require('express');
const router = express.Router();
const ExportController = require('../controllers/ExportController');
const { requireAuth, requireStaff } = require('../middleware/authMiddleware');

router.get('/alumni.:format', requireAuth, requireStaff, (req, res) => ExportController.alumni(req, res));
router.get('/applications.:format', requireAuth, requireStaff, (req, res) => ExportController.applications(req, res));

module.exports = router;
