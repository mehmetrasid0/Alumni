/**
 * Mezun ve ilan ayrıntı sayfalarının ortak iskeleti.
 * Buraya gelen bütün kayıt alanları çağıran tarafta escapeRecord ile kaçırılmış olmalıdır.
 */
const LABELS = {
  Remote: 'Uzaktan', Hybrid: 'Hibrit', 'On-site': 'Ofiste',
  'Full-time': 'Tam zamanlı', 'Part-time': 'Yarı zamanlı', Internship: 'Staj', Contract: 'Sözleşmeli', Freelance: 'Serbest',
  'Entry-Level': 'Yeni başlayan', 'Mid-Level': 'Orta düzey', Senior: 'Kıdemli', Lead: 'Yönetici', Executive: 'Üst düzey yönetici'
};
const label = (value) => LABELS[value] || value || '';

/** Yalnızca http(s) bağlantıları tıklanabilir. */
const safeLink = (url) => (/^https?:\/\//i.test(String(url || '')) ? url : null);

/** Değeri olmayan satır hiç yazılmaz. */
const facts = (rows) => rows.filter(([, value]) => value)
  .map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');

function detailPage({ title, heading, lead = '', media = '', body, back }) {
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
      <ul class="nav-links" id="navLinks"><li><a href="/">Ana Sayfa</a></li></ul>
      <button class="mobile-toggle" id="mobileToggle" aria-label="Menü"><span></span><span></span><span></span></button>
    </div>
  </nav>
  <main>
    <header class="detail-head">
      <div class="container">
        <a class="back" href="${back.href}">${back.text}</a>
        <div class="detail-title">${media}<div><h1>${heading}</h1>${lead ? `<p>${lead}</p>` : ''}</div></div>
      </div>
    </header>
    <div class="container detail-body">${body}</div>
  </main>
  <script>
    document.getElementById('mobileToggle').addEventListener('click', function () { document.getElementById('navLinks').classList.toggle('active'); });
  </script>
  <script src="/js/auth-nav.js"></script>
</body>
</html>`;
}

module.exports = { detailPage, facts, label, safeLink };
