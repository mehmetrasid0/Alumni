/** Akademisyenler: kadro unvana göre, projeler yıla göre. */
(async function () {
  const $ = (id) => document.getElementById(id);
  const { esc, face } = window.People;
  let staff = [];
  try {
    const json = await (await fetch('/api/academics', { credentials: 'same-origin' })).json();
    if (!json.success) throw new Error(json.error);
    staff = json.data;
  } catch {
    $('staffGroups').innerHTML = '<div class="dir-empty"><h2>Akademisyen listesi şu an açılamıyor</h2><p>Bağlantını kontrol edip sayfayı yenile.</p></div>';
    return;
  }
  $('staffGroups').setAttribute('aria-busy', 'false');
  $('staffCount').textContent = staff.length;
  const safe = (url) => (/^https?:\/\//i.test(url || '') ? url : null);
  const fullName = (a) => `${a.title} ${a.name}`;
  const groups = [
    ['Bölüm yönetimi', staff.filter((a) => a.duty)],
    ['Öğretim üyeleri', staff.filter((a) => !a.duty && !/^(arş|öğr\. ?gör)/i.test(a.title))],
    ['Araştırma ve öğretim görevlileri', staff.filter((a) => !a.duty && /^(arş|öğr\. ?gör)/i.test(a.title))]
  ].filter(([, list]) => list.length);
  $('staffGroups').innerHTML = groups.length ? groups.map(([name, list]) => `<section class="term"><h2 class="words">${name}<small>${list.length} kişi</small></h2><ul class="staff">${list.map((a) => `
    <li id="a${a.id}">${face(a)}<div><h3>${esc(a.name)}</h3><p>${esc(a.title)}</p>${a.duty ? `<p class="duty">${esc(a.duty)}</p>` : ''}${a.projects.length ? `<p>${a.projects.length} projede yer aldı</p>` : ''}</div>${safe(a.profileUrl) ? `<a class="out" href="${esc(a.profileUrl)}" target="_blank" rel="noopener" aria-label="${esc(fullName(a))}, üniversite profili">Üniversite profili</a>` : ''}</li>`).join('')}</ul></section>`).join('')
    : '<div class="dir-empty"><h2>Liste henüz boş</h2><p>Yönetici akademisyen eklediğinde burada görünür.</p></div>';

  // Aynı proje birden çok hocada geçer: tek satırda, görevleriyle
  const projects = new Map();
  for (const a of staff) for (const p of a.projects) {
    if (!projects.has(p.name)) projects.set(p.name, { ...p, people: [] });
    projects.get(p.name).people.push({ name: a.name, role: p.role });
  }
  const lastYear = (p) => Number((p.period || '').match(/\d{4}(?!.*\d{4})/) || 0);
  const sorted = [...projects.values()].sort((a, b) => lastYear(b) - lastYear(a) || a.name.localeCompare(b.name, 'tr'));
  if (sorted.length) {
    $('projects').hidden = false;
    $('projectList').innerHTML = sorted.map((p) => `<article class="project"><time>${esc(p.period)}</time><div><h3>${esc(p.name)}</h3><p>${esc([p.support, p.people.sort((x, y) => (y.role === 'Yürütücü') - (x.role === 'Yürütücü')).map((x) => `${x.name} (${(x.role || '').toLocaleLowerCase('tr')})`).join(', ')].filter(Boolean).join('. '))}</p></div></article>`).join('');
  }
  if (/^#a\d+$/.test(window.location.hash)) { const el = document.querySelector(window.location.hash); if (el) el.scrollIntoView({ block: 'center' }); }
})();
