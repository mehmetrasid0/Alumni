/**
 * HTML output helpers for server-rendered pages.
 */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Copy a model DTO with every string escaped, ready to interpolate into HTML.
 * Fields named *Url / *_url are dropped unless they are http(s) or site-relative links,
 * so a stored "javascript:" link can never be rendered.
 */
function escapeRecord(record) {
  if (!record) return record;
  if (Array.isArray(record)) return record.map((v) => (typeof v === 'string' ? escapeHtml(v) : escapeNested(v)));
  const out = {};
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === 'string') {
      const isUrl = /(Url|_url)$/.test(key);
      out[key] = isUrl && !/^(https?:\/\/|\/(?!\/))/i.test(value) ? null : escapeHtml(value);
    } else {
      out[key] = escapeNested(value);
    }
  }
  return out;
}

/** Arrays and plain objects at any depth; dates and numbers pass through. */
function escapeNested(value) {
  const plain = value && typeof value === 'object' && (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype);
  return plain ? escapeRecord(value) : value;
}

module.exports = { escapeHtml, escapeRecord };
