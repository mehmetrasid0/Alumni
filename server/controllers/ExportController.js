/**
 * ============================================================================
 * Alumni Tracker — Export Controller (Phase 9: CSV / PDF Analytics Export)
 * ============================================================================
 * Architectural Layer: CONTROLLER
 * Routes: server/routes/exportRoutes.js
 * Security: requireAuth + requireStaff (admin, coordinator). Exports contain
 *           contact data (e-mail, phone) for every record, so they are not
 *           offered to regular alumni even though the web directory is public.
 *
 * Endpoints:
 *   GET /api/exports/alumni.csv | alumni.pdf
 *       Filters (same as GET /api/users): q, department, graduationYear, skill
 *   GET /api/exports/applications.csv | applications.pdf
 *       Filters (same as GET /api/applications): jobId, applicantId, status, search
 *   CSV only: delimiter=semicolon  → ';' separated (Turkish Excel locale)
 * ============================================================================
 */

const User = require('../models/User');
const Application = require('../models/Application');
const { toCsv, streamPdfTable, formatDate } = require('../services/exportService');
const { roleLabel } = require('../utils/roles');

const SUPPORTED_FORMATS = ['csv', 'pdf'];

const APPLICATION_STATUS_LABELS = {
  submitted: 'Gönderildi',
  under_review: 'İncelemede',
  shortlisted: 'Ön Eleme',
  interview_scheduled: 'Mülakat',
  accepted: 'Kabul',
  rejected: 'Red',
  withdrawn: 'Geri Çekildi'
};

const ALUMNI_CSV_COLUMNS = [
  { key: 'fullName', label: 'Ad Soyad' },
  { key: 'email', label: 'E-posta' },
  { key: 'studentId', label: 'Öğrenci No' },
  { key: 'department', label: 'Bölüm' },
  { key: 'degree', label: 'Derece' },
  { key: 'graduationYear', label: 'Mezuniyet Yılı' },
  { key: 'currentCompany', label: 'Şirket' },
  { key: 'jobTitle', label: 'Unvan' },
  { key: 'city', label: 'Şehir' },
  { key: 'country', label: 'Ülke' },
  { key: 'phone', label: 'Telefon' },
  { key: 'linkedinUrl', label: 'LinkedIn' },
  { key: 'skills', label: 'Yetenekler' },
  { key: 'userRole', label: 'Hesap Türü', value: r => roleLabel(r.userRole) },
  { key: 'createdAt', label: 'Kayıt Tarihi', value: r => formatDate(r.createdAt) }
];

// PDF has a fixed page width, so it carries a narrower set of columns.
const ALUMNI_PDF_COLUMNS = [
  { key: 'fullName', label: 'Ad Soyad', width: 1.4 },
  { key: 'email', label: 'E-posta', width: 1.6 },
  { key: 'department', label: 'Bölüm', width: 1.4 },
  { key: 'graduationYear', label: 'Mez. Yılı', width: 0.75 },
  { key: 'degree', label: 'Derece', width: 0.7 },
  { key: 'currentCompany', label: 'Şirket', width: 1.2 },
  { key: 'jobTitle', label: 'Unvan', width: 1.2 },
  { key: 'location', label: 'Konum', width: 1, value: r => [r.city, r.country].filter(Boolean).join(', ') },
  { key: 'phone', label: 'Telefon', width: 1 }
];

const APPLICATION_CSV_COLUMNS = [
  { key: 'applicantName', label: 'Aday' },
  { key: 'applicantEmail', label: 'Aday E-posta' },
  { key: 'applicantDepartment', label: 'Bölüm' },
  { key: 'applicantGraduationYear', label: 'Mezuniyet Yılı' },
  { key: 'jobTitle', label: 'İlan' },
  { key: 'companyName', label: 'Şirket' },
  { key: 'jobLocation', label: 'Konum' },
  { key: 'status', label: 'Durum', value: r => APPLICATION_STATUS_LABELS[r.status] || r.status },
  { key: 'appliedAt', label: 'Başvuru Tarihi', value: r => formatDate(r.appliedAt) },
  { key: 'updatedAt', label: 'Güncellenme Tarihi', value: r => formatDate(r.updatedAt) },
  { key: 'resumeUrl', label: 'Özgeçmiş' },
  { key: 'notes', label: 'Notlar' }
];

const APPLICATION_PDF_COLUMNS = [
  { key: 'applicantName', label: 'Aday', width: 1.3 },
  { key: 'applicantEmail', label: 'E-posta', width: 1.5 },
  { key: 'applicantDepartment', label: 'Bölüm', width: 1.2 },
  { key: 'jobTitle', label: 'İlan', width: 1.4 },
  { key: 'companyName', label: 'Şirket', width: 1.2 },
  { key: 'status', label: 'Durum', width: 0.8, value: r => APPLICATION_STATUS_LABELS[r.status] || r.status },
  { key: 'appliedAt', label: 'Başvuru', width: 0.8, value: r => formatDate(r.appliedAt) },
  { key: 'notes', label: 'Notlar', width: 1.6 }
];

function describeFilters(filters) {
  const parts = Object.entries(filters)
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 'all')
    .map(([k, v]) => `${k}: ${v}`);
  return parts.length ? `Filtreler — ${parts.join(' · ')}` : 'Filtre yok (tüm kayıtlar)';
}

function pickFilters(query, keys) {
  const out = {};
  keys.forEach((k) => {
    if (query[k] !== undefined && query[k] !== '') out[k] = String(query[k]);
  });
  return out;
}

class ExportController {
  /**
   * Shared response writer for both resources.
   */
  send(req, res, { baseName, title, rows, filters, csvColumns, pdfColumns }) {
    const format = String(req.params.format || '').toLowerCase();
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `${baseName}-${stamp}.${format}`;
    res.locals.exportRowCount = rows.length;

    if (format === 'csv') {
      const delimiter = ['semicolon', ';'].includes(String(req.query.delimiter || '').toLowerCase()) ? ';' : ',';
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.status(200).send(toCsv(rows, csvColumns, { delimiter }));
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    const generatedBy = req.authUser && req.authUser.email ? ` · Oluşturan: ${req.authUser.email}` : '';
    const subtitle = `${rows.length} kayıt · ${new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}${generatedBy}\n${describeFilters(filters)}`;
    return streamPdfTable(res, { title, subtitle, columns: pdfColumns, rows });
  }

  guardFormat(req, res) {
    const format = String(req.params.format || '').toLowerCase();
    if (!SUPPORTED_FORMATS.includes(format)) {
      res.status(400).json({
        success: false,
        error: `Unsupported export format '${format}'. Allowed: ${SUPPORTED_FORMATS.join(', ')}`
      });
      return false;
    }
    return true;
  }

  /**
   * [GET /api/exports/alumni.:format]
   */
  async alumni(req, res) {
    if (!this.guardFormat(req, res)) return undefined;
    try {
      const filters = pickFilters(req.query, ['q', 'department', 'graduationYear', 'skill', 'userRole']);
      const rows = await User.findAll(filters);
      return this.send(req, res, {
        baseName: 'mezun-rehberi',
        title: 'Mezun Rehberi',
        rows,
        filters,
        csvColumns: ALUMNI_CSV_COLUMNS,
        pdfColumns: ALUMNI_PDF_COLUMNS
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message || 'Failed to export alumni' });
    }
  }

  /**
   * [GET /api/exports/applications.:format]
   */
  async applications(req, res) {
    if (!this.guardFormat(req, res)) return undefined;
    try {
      const filters = pickFilters(req.query, ['jobId', 'applicantId', 'status', 'search']);
      const rows = await Application.findAll(filters);
      return this.send(req, res, {
        baseName: 'is-basvurulari',
        title: 'İş Başvuruları',
        rows,
        filters,
        csvColumns: APPLICATION_CSV_COLUMNS,
        pdfColumns: APPLICATION_PDF_COLUMNS
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message || 'Failed to export applications' });
    }
  }
}

module.exports = new ExportController();
