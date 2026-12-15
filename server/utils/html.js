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
  const out = {};
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === 'string') {
      const isUrl = /(Url|_url)$/.test(key);
      out[key] = isUrl && !/^(https?:\/\/|\/(?!\/))/i.test(value) ? null : escapeHtml(value);
    } else if (Array.isArray(value)) {
      out[key] = value.map((v) => (typeof v === 'string' ? escapeHtml(v) : v));
    } else {
      out[key] = value;
    }
  }
  return out;
}

module.exports = { escapeHtml, escapeRecord };
