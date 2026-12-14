/**
 * ============================================================================
 * Alumni Tracker — Export Service (CSV & PDF Rendering)
 * ============================================================================
 * Architectural Layer: SERVICE (Phase 9 — Analytics Export)
 * Description:
 *   Format-agnostic helpers used by ExportController. A "column" is
 *   { key, label, width?, value?(row) } and is shared by both renderers so the
 *   CSV and PDF versions of a report always contain the same fields.
 *
 *   - toCsv()        : RFC 4180 CSV with UTF-8 BOM (Excel opens Turkish chars
 *                      correctly) and spreadsheet formula-injection guarding.
 *   - streamPdfTable : Landscape A4 table report streamed straight to the HTTP
 *                      response with pdfkit, using bundled DejaVu Sans fonts
 *                      (the built-in PDF fonts cannot render ş, ğ, ı, İ).
 * ============================================================================
 */

const path = require('path');
const PDFDocument = require('pdfkit');

const FONT_REGULAR = path.join(__dirname, '..', 'assets', 'fonts', 'DejaVuSans.ttf');
const FONT_BOLD = path.join(__dirname, '..', 'assets', 'fonts', 'DejaVuSans-Bold.ttf');

function cellValue(row, column) {
  const raw = typeof column.value === 'function' ? column.value(row) : row[column.key];
  if (raw === null || raw === undefined) return '';
  if (Array.isArray(raw)) return raw.join(', ');
  if (raw instanceof Date) return raw.toISOString();
  return String(raw);
}

/**
 * Format an ISO timestamp / Date as YYYY-MM-DD (empty string when missing).
 */
function formatDate(value) {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toISOString().slice(0, 10);
}

// ----------------------------------------------------------------------------
// CSV
// ----------------------------------------------------------------------------

function escapeCsv(value, delimiter) {
  let text = value;
  // Neutralise spreadsheet formula injection (=, +, -, @, tab, CR at cell start),
  // but leave plain phone numbers / signed numbers such as "+90 555 000 00 00" intact.
  if (/^[=+\-@\t\r]/.test(text) && !/^[+-]?[\d\s().-]+$/.test(text)) text = `'${text}`;
  if (text.includes('"') || text.includes(delimiter) || /[\r\n]/.test(text)) {
    text = `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Build a CSV document from rows.
 * @param {Array<Object>} rows
 * @param {Array<{key:string,label:string,value?:Function}>} columns
 * @param {Object} [opts]
 * @param {string} [opts.delimiter=','] - ',' or ';' (Turkish Excel default is ';')
 * @returns {string}
 */
function toCsv(rows, columns, opts = {}) {
  const delimiter = opts.delimiter === ';' ? ';' : ',';
  const lines = [columns.map(c => escapeCsv(c.label, delimiter)).join(delimiter)];
  for (const row of rows) {
    lines.push(columns.map(c => escapeCsv(cellValue(row, c), delimiter)).join(delimiter));
  }
  return '﻿' + lines.join('\r\n') + '\r\n';
}

// ----------------------------------------------------------------------------
// PDF
// ----------------------------------------------------------------------------

/**
 * Stream a tabular PDF report to a writable stream (usually the Express res).
 * @param {stream.Writable} out
 * @param {Object} report
 * @param {string} report.title
 * @param {string} [report.subtitle]
 * @param {Array<{key:string,label:string,width?:number,value?:Function}>} report.columns
 *        width is a relative weight (default 1).
 * @param {Array<Object>} report.rows
 * @returns {PDFDocument}
 */
function streamPdfTable(out, { title, subtitle, columns, rows }) {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margins: { top: 40, bottom: 40, left: 36, right: 36 },
    bufferPages: true,
    info: { Title: title, Author: 'Alumni Tracker', Creator: 'Alumni Tracker Export Service' }
  });
  doc.registerFont('body', FONT_REGULAR);
  doc.registerFont('bold', FONT_BOLD);
  doc.pipe(out);

  const left = doc.page.margins.left;
  const usableWidth = doc.page.width - left - doc.page.margins.right;
  const bottomLimit = () => doc.page.height - doc.page.margins.bottom - 16;
  const totalWeight = columns.reduce((sum, c) => sum + (c.width || 1), 0);
  const widths = columns.map(c => (usableWidth * (c.width || 1)) / totalWeight);
  const PAD = 4;
  const FONT_SIZE = 8;

  function rowHeight(texts, font) {
    doc.font(font).fontSize(FONT_SIZE);
    let h = 0;
    texts.forEach((t, i) => {
      h = Math.max(h, doc.heightOfString(t || ' ', { width: widths[i] - PAD * 2 }));
    });
    return h + PAD * 2;
  }

  function drawRow(texts, y, { font, fill }) {
    const h = rowHeight(texts, font);
    if (fill) doc.rect(left, y, usableWidth, h).fill(fill);
    doc.fillColor('#111827').font(font).fontSize(FONT_SIZE);
    let x = left;
    texts.forEach((t, i) => {
      doc.text(t, x + PAD, y + PAD, { width: widths[i] - PAD * 2 });
      x += widths[i];
    });
    doc.moveTo(left, y + h).lineTo(left + usableWidth, y + h).lineWidth(0.4).strokeColor('#D1D5DB').stroke();
    return y + h;
  }

  const headerTexts = columns.map(c => c.label);
  const drawHeader = (y) => drawRow(headerTexts, y, { font: 'bold', fill: '#FDE68A' });

  // Title block (first page only)
  doc.font('bold').fontSize(16).fillColor('#111827').text(title, left, doc.page.margins.top);
  doc.font('body').fontSize(9).fillColor('#4B5563')
    .text(subtitle || '', { width: usableWidth })
    .moveDown(0.6);

  let y = drawHeader(doc.y);

  if (rows.length === 0) {
    doc.font('body').fontSize(10).fillColor('#6B7280').text('Kayıt bulunamadı.', left, y + 10);
  }

  rows.forEach((row, index) => {
    const texts = columns.map(c => cellValue(row, c));
    if (y + rowHeight(texts, 'body') > bottomLimit()) {
      doc.addPage();
      y = drawHeader(doc.page.margins.top);
    }
    y = drawRow(texts, y, { font: 'body', fill: index % 2 === 1 ? '#F9FAFB' : null });
  });

  // Footer with page numbers on every page
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const footerY = doc.page.height - doc.page.margins.bottom - 8;
    doc.page.margins.bottom = 0; // writing inside the bottom margin must not trigger a new page
    doc.font('body').fontSize(7).fillColor('#6B7280').text(
      `Alumni Tracker · ${title} · Sayfa ${i + 1} / ${range.count}`,
      left,
      footerY,
      { width: usableWidth, align: 'center', lineBreak: false }
    );
  }

  doc.end();
  return doc;
}

module.exports = { toCsv, streamPdfTable, formatDate };
