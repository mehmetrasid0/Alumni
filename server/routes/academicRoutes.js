/**
 * Akademisyenler: sayfa ve liste herkese açık, değişiklik yalnızca yöneticiye.
 */
const express = require('express');
const path = require('path');
const Academic = require('../models/Academic');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

const answer = (work, status = 200) => async (req, res) => {
  try {
    const data = await work(req);
    return res.status(status).json({ success: true, ...(Array.isArray(data) ? { count: data.length } : {}), data: data ?? null });
  } catch (err) {
    if (!err.statusCode) console.error('[academics]', err.message);
    return res.status(err.statusCode || 500).json({ success: false, error: err.statusCode ? err.message : 'Akademisyen listesi şu an açılamıyor.' });
  }
};

router.param('academicId', (req, res, next, id) => (/^\d{1,9}$/.test(id) ? next() : res.status(404).json({ success: false, error: 'Kayıt bulunamadı.' })));

router.get('/academics', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'academics.html')));
router.get('/api/academics', answer(() => Academic.findAll()));
router.post('/api/academics', requireAuth, requireAdmin, answer((req) => Academic.create(req.body), 201));
router.patch('/api/academics/:academicId', requireAuth, requireAdmin, answer((req) => Academic.update(req.params.academicId, req.body)));
router.delete('/api/academics/:academicId', requireAuth, requireAdmin, answer((req) => Academic.delete(req.params.academicId)));

module.exports = router;
