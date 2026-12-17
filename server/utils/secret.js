/**
 * Oturum ve OAuth imzaları için tek gizli anahtar.
 * Ortamda tanımlı değilse tahmin edilebilir bir değer yerine her açılışta yenisi üretilir:
 * site çalışır, ama yeniden başlayınca herkesin tekrar giriş yapması gerekir.
 */
const crypto = require('crypto');
require('dotenv').config(); // bu dosya server.js'teki yüklemeden önce çalışır

const configured = process.env.SESSION_SECRET || process.env.JWT_SECRET;
if (!configured) console.warn('[secret] SESSION_SECRET tanımlı değil, bu açılış için geçici bir anahtar üretildi.');

module.exports = configured || crypto.randomBytes(32).toString('hex');
