/**
 * Mezun ve ilan ayrıntı sayfalarının ortak iskeleti.
 * Buraya gelen bütün kayıt alanları çağıran tarafta escapeRecord ile kaçırılmış olmalıdır.
 */
const { escapeHtml, escapeRecord } = require('./html');

const LABELS = {
  Remote: 'Uzaktan', Hybrid: 'Hibrit', 'On-site': 'Ofiste',
  'Full-time': 'Tam zamanlı', 'Part-time': 'Yarı zamanlı', Internship: 'Staj', Contract: 'Sözleşmeli', Freelance: 'Serbest',
  'Information Systems (YBS)': 'Yönetim Bilişim Sistemleri', 'Management Information Systems': 'Yönetim Bilişim Sistemleri', 'Management Information Systems (YBS)': 'Yönetim Bilişim Sistemleri', 'Public Finance': 'Maliye', 'International Relations': 'Siyaset Bilimi ve Uluslararası İlişkiler', 'Computer Engineering': 'Bilgisayar Mühendisliği',
  'Software Engineering': 'Yazılım Mühendisliği', 'Industrial Engineering': 'Endüstri Mühendisliği', 'Electrical &amp; Electronics': 'Elektrik Elektronik', 'Business Administration': 'İşletme', Economics: 'İktisat',
  Istanbul: 'İstanbul', Izmir: 'İzmir', London: 'Londra', Turkey: 'Türkiye', Germany: 'Almanya', Ireland: 'İrlanda', 'United Kingdom': 'Birleşik Krallık', 'United States': 'ABD', Netherlands: 'Hollanda', International: '',
  'Entry-Level': 'Yeni başlayan', 'Mid-Level': 'Orta düzey', Senior: 'Kıdemli', Lead: 'Yönetici', Executive: 'Üst düzey yönetici'
};
const label = (value) => LABELS[value] ?? value ?? '';

/** label() ile aynı, ama seçenek listelerinde kullanılmak üzere [değer, yazı] çifti döner. */
const choices = (values) => values.map((value) => [value, label(value)]);

/** Yalnızca http(s) bağlantıları tıklanabilir. */
const safeLink = (url) => (/^https?:\/\//i.test(String(url || '')) ? url : null);

/** Değeri olmayan satır hiç yazılmaz. */
const facts = (rows) => rows.filter(([, value]) => value)
  .map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');

function detailPage({ title, heading, lead = '', media = '', body, back, single = false }) {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | Alumni Tracker</title>
  <link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/css/style.css">
  <link rel="stylesheet" href="/css/experience.css">
</head>
<body>
  <nav class="navbar" id="navbar" aria-label="Ana menü">
    <div class="container">
      <a href="/" class="navbar-brand">
        <div class="mis-2x2-mark" aria-hidden="true">
          <span class="c-blue">M</span><span class="c-green">2</span>
          <span class="c-yellow">I</span><span class="c-black">S</span>
        </div>
        <span>AlumniTracker</span>
      </a>
      <ul class="nav-links" id="navLinks"></ul>
      <button class="mobile-toggle" id="mobileToggle" aria-label="Menü" aria-expanded="false" aria-controls="navLinks"><span></span><span></span><span></span></button>
    </div>
  </nav>
  <main>
    <header class="detail-head">
      <div class="container">
        <a class="back" href="${back.href}">${back.text}</a>
        <div class="detail-title">${media}<div><h1>${heading}</h1>${lead ? `<p>${lead}</p>` : ''}</div></div>
      </div>
    </header>
    <div class="container detail-body${single ? ' single' : ''}">${body}</div>
  </main>
  <script src="/js/face.js"></script>
  <script src="/js/auth-nav.js"></script>
</body>
</html>`;
}

/**
 * Ekleme ve düzenleme formları. values ham gelir, burada kaçırılır.
 * fields: [ad, etiket, { type, options, attrs, hint }]
 */
function formPage({ title, action, back, submit, fields, values = {}, error = '' }) {
  const v = escapeRecord(values || {});
  const raw = values || {};
  const control = ([name, text, { type = 'text', options, attrs = '', hint = '' } = {}]) => {
    const id = `f-${name}`;
    const value = Array.isArray(v[name]) ? v[name].join(', ') : v[name] ?? '';
    const help = hint ? `<small>${hint}</small>` : '';
    if (type === 'check') return `<label class="check"><input type="checkbox" id="${id}" name="${name}" value="true" ${raw[name] === true || raw[name] === 'true' ? 'checked' : ''}> ${text}</label>`;
    if (options) return `<label for="${id}">${text}</label><select id="${id}" name="${name}" ${attrs}>${options.map(([key, shown]) => `<option value="${key}" ${String(raw[name] ?? '') === key ? 'selected' : ''}>${shown}</option>`).join('')}</select>`;
    if (type === 'area') return `<label for="${id}">${text}</label><textarea id="${id}" name="${name}" rows="6" ${attrs}>${value}</textarea>${help}`;
    return `<label for="${id}">${text}</label><input type="${type}" id="${id}" name="${name}" value="${value}" ${attrs}>${help}`;
  };
  return detailPage({
    title, heading: title, back, single: true,
    body: `<form class="detail-form" action="${action}" method="POST">
      ${error ? `<p role="alert">${escapeHtml(error)}</p>` : ''}
      ${fields.map(control).join('\n      ')}
      <button class="btn-ch-yellow" type="submit">${submit}</button>
    </form>`
  });
}

/** Tek cümlelik bilgi ya da hata sayfası. */
const notePage = (heading, text, back) => detailPage({ title: heading, heading, back, body: `<section><p>${escapeHtml(text)}</p></section>` });

module.exports = { detailPage, formPage, notePage, choices, facts, label, safeLink };
