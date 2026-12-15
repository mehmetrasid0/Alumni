/**
 * Ana sayfa. Bütün isimler, sayılar ve ilanlar API'den gelir. Veri yoksa ilgili cümle yazılmaz.
 * 3B sahne (gate-scene.js) ayrı yüklenir. Gelmezse sayfa fotoğraf ve düz haritayla çalışır.
 */
const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let sceneChoice = null;
try { sceneChoice = localStorage.getItem('scene'); } catch { /* depolama kapalı */ }
/** Cihaz ayarı geçerlidir, ziyaretçi bu sayfada tersini seçmediyse. */
const calm = { get matches() { return sceneChoice === 'off' || (reduced.matches && sceneChoice !== 'on'); } };
root.classList.toggle('calm', calm.matches);

/* ---------- Veritabanındaki İngilizce yer ve bölüm adlarının Türkçesi ---------- */
const TR = {
  istanbul: 'İstanbul', izmir: 'İzmir', london: 'Londra', dublin: 'Dublin', berlin: 'Berlin', munich: 'Münih', paris: 'Paris',
  'new york': 'New York', cologne: 'Köln', vienna: 'Viyana', zurich: 'Zürih', brussels: 'Brüksel', copenhagen: 'Kopenhag',
  'information systems (ybs)': 'Yönetim Bilişim Sistemleri', 'management information systems': 'Yönetim Bilişim Sistemleri',
  'computer engineering': 'Bilgisayar Mühendisliği', 'software engineering': 'Yazılım Mühendisliği',
  'industrial engineering': 'Endüstri Mühendisliği', 'electrical & electronics': 'Elektrik Elektronik',
  'business administration': 'İşletme', economics: 'İktisat'
};
const fold = (s) => String(s ?? '').replace(/İ/g, 'i').toLowerCase().trim();
const tr = (s) => TR[fold(s)] || String(s ?? '').trim();

const FIELDS = [
  { name: 'Yazılım', re: /software|developer|frontend|back-?end|full.?stack|\bios\b|android|yazılım|geliştirici|programc/i, skills: /react|node|java|typescript|python|swift|\bgo\b|vue|django|express|\.net|c#/i },
  { name: 'Veri ve analiz', re: /\bdata\b|\bveri\b|analyst|analist|analytics|business intelligence|iş zekası/i, skills: /\bsql\b|power ?bi|tableau|pandas|data|veri|\bexcel\b/i },
  { name: 'Ürün ve proje', re: /product|ürün|project|proje|scrum|agile/i, skills: /product|ürün|scrum|agile|user research|proje/i },
  { name: 'Bulut ve altyapı', re: /cloud|devops|bulut|altyapı|infrastructure|architect|mimar|sistem yönet/i, skills: /\baws\b|azure|\bgcp\b|kubernetes|docker|ci\/cd|cloud/i },
  { name: 'Siber güvenlik', re: /security|güvenlik/i, skills: /security|güvenlik|siem|pentest/i },
  { name: 'Finans ve danışmanlık', re: /financ|finans|bank|audit|denet|muhasebe|account(ant|ing)|consult|danışman|econom|ekonom|iktisat/i, skills: /finans|financ|muhasebe|\bsap\b|\berp\b/i },
  { name: 'Pazarlama ve medya', re: /market|pazarlama|media|medya|marka|brand|reklam|cast/i, skills: /marketing|pazarlama|media|medya|\bcrm\b|\bseo\b/i }
];
const fieldOf = (role) => FIELDS.find((f) => f.re.test(role || ''))?.name || null;

function score(item, field) {
  const title = item.role || item.title || '';
  const hits = (item.skills || []).filter((s) => field.skills.test(s)).length;
  return (field.re.test(title) ? 10 : 0) + (hits >= 2 ? hits : 0);
}

/* ---------- Yüzler ---------- */
function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0] || '')[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '');
}
function face(u) {
  const tone = [...String(u.name || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 5;
  const body = u.avatarUrl ? `<img src="${esc(u.avatarUrl)}" alt="" loading="lazy">` : `<b aria-hidden="true">${esc(initials(u.name).toLocaleUpperCase('tr'))}</b>`;
  return `<span class="face-slot"><span class="face" data-tone="${tone}">${body}</span></span>`;
}
const workLine = (u) => [u.role, u.company].filter(Boolean).join(', ') || 'Mezun';
const personRow = (u) => `<a class="person" href="/users/${encodeURIComponent(u.id)}">${face(u)}<span><strong>${esc(u.name)}</strong><small>${esc(workLine(u))}</small></span></a>`;
const plural = (list, n = 2) => {
  const a = list.slice(0, n);
  return a.length < 2 ? (a[0] || '') : `${a.slice(0, -1).join(', ')} ve ${a[a.length - 1]}`;
};
function tally(list, pick) {
  const m = new Map();
  for (const x of list) { const k = pick(x); if (k) m.set(k, (m.get(k) || 0) + 1); }
  return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'tr'));
}

/* ---------- Veri ---------- */
async function getJson(url) {
  try {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) return null;
    const json = await res.json();
    return json && json.success ? json : null;
  } catch { return null; }
}
const usersReady = getJson('/api/users').then((j) => (j && Array.isArray(j.data) ? j.data : []));
let jobsFailed = false;
const jobsReady = getJson('/api/jobs').then((j) => { jobsFailed = !j; return j; }).then((j) => (j && Array.isArray(j.data) ? j.data.filter((x) => (x.status || 'active') === 'active') : []));
const newsReady = getJson('/api/announcements?status=published').then((j) => (j && Array.isArray(j.data) ? j.data : []));
const mapReady = getJson('/api/integrations/map-data').then((j) => (j && Array.isArray(j.alumniPoints) ? j.alumniPoints : []));
const dotsReady = fetch('/data/land-dots.bin').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => (b ? new Int16Array(b) : null)).catch(() => null);

/** "Istanbul, Turkey" ve "İstanbul, Türkiye" aynı yerdir: yakın noktaları birleştir. */
function mergeCities(points) {
  const out = [];
  for (const p of points) {
    const lat = Number(p.lat); const lon = Number(p.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const same = out.find((c) => Math.abs(c.lat - lat) < 0.25 && Math.abs(c.lon - lon) < 0.25);
    const members = p.members || [];
    if (same) { same.count += p.count; same.members.push(...members); } else out.push({ name: tr(p.city || p.label), query: p.city || p.label, lat, lon, count: p.count, members: [...members] });
  }
  return out.sort((a, b) => b.count - a.count);
}

/* ---------- Açılış ---------- */
usersReady.then((users) => {
  if (!users.length) return;
  const shown = [...users].sort((a, b) => Boolean(b.avatarUrl) - Boolean(a.avatarUrl)).slice(0, 4);
  $('introPeople').innerHTML = `<span class="stack" aria-hidden="true">${shown.map(face).join('')}</span><span>Rehberde ${users.length} mezun var.</span>`;
});

document.addEventListener('auth:ready', (e) => {
  if (!e.detail || !e.detail.authenticated) return;
  document.querySelectorAll('[data-guest-cta]').forEach((a) => { a.textContent = 'Profilime git'; a.href = '/profile'; });
  $('joinTitle').textContent = 'Bilgilerin güncel mi?';
  $('joinText').textContent = 'Şehrin, şirketin ve yetkinliklerin ne kadar güncelse öğrenciler seni o kadar kolay bulur.';
});

/* ---------- Şehirler ---------- */
let scene = null;
let cities = [];
let chosen = -1;

function chooseCity(i, { spin = true } = {}) {
  chosen = i;
  const c = cities[i];
  document.querySelectorAll('.city').forEach((b, n) => {
    b.setAttribute('aria-pressed', String(n === i));
    if (n === i && root.classList.contains('scene')) {
      const list = b.parentElement;
      list.scrollTo({ left: b.offsetLeft - list.offsetLeft - 24, top: b.offsetTop - list.offsetTop - 50, behavior: 'smooth' });
    }
  });
  const people = c.members.slice(0, window.innerWidth < 700 ? 2 : 3);
  $('cityPeople').innerHTML = `<h3>${esc(c.name)}: ${c.count} mezun</h3>${people.map(personRow).join('')}
    ${c.count > people.length ? '<a class="text-link more" href="/map">Diğerlerini haritada gör</a>' : ''}`;
  if (scene && spin) scene.focusCity(i);
  drawFlatMap();
}

async function setupCities() {
  cities = mergeCities(await mapReady);
  const byId = new Map((await usersReady).map((u) => [u.id, u]));
  for (const c of cities) c.members = c.members.map((m) => byId.get(m.id) || m);
  if (!cities.length) {
    $('atlasTitle').textContent = 'Haritada ilk nokta sen ol.';
    $('atlasText').textContent = 'Profiline şehrini eklediğinde burada görünürsün.';
    return;
  }
  const total = cities.reduce((a, c) => a + c.count, 0);
  $('atlasTitle').textContent = cities.length > 1 ? `${total} mezun, ${cities.length} şehir.` : `${total} mezun ${cities[0].name} şehrinde.`;
  $('atlasText').textContent = cities.length > 1 ? 'Bir şehre dokun, kimler var gör.' : 'Başka bir şehirdeysen kayıt ol, haritaya ikinci noktayı sen koy.';
  $('cityList').innerHTML = cities.map((c, i) => `<button type="button" class="city" data-i="${i}" aria-pressed="false">${esc(c.name)} <span>${c.count}</span></button>`).join('');
  $('cityList').addEventListener('click', (e) => { const b = e.target.closest('.city'); if (b) chooseCity(Number(b.dataset.i)); });
  chooseCity(0, { spin: false });
}

/** Hareketsiz sürüm: aynı noktalarla düz harita, şehirlerin bulunduğu bölgeye yakınlaşır. */
let flatDots = null;
function drawFlatMap() {
  const canvas = $('flatMap');
  if (root.classList.contains('scene') || !flatDots) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth; const h = canvas.clientHeight;
  if (!w) return;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const g = canvas.getContext('2d'); g.scale(dpr, dpr);
  const lons = [10, 45, ...cities.map((c) => c.lon)]; const lats = [30, 56, ...cities.map((c) => c.lat)];
  let west = Math.min(...lons) - 8; let east = Math.max(...lons) + 8; let south = Math.min(...lats) - 6; let north = Math.max(...lats) + 6;
  const k = Math.min(w / (east - west), h / ((north - south) * 1.3));
  const cx = (west + east) / 2; const cy = (south + north) / 2;
  const at = (lon, lat) => [w / 2 + (lon - cx) * k, h / 2 - (lat - cy) * k * 1.3];
  g.fillStyle = 'rgba(241,239,230,.42)';
  const r = Math.max(1, Math.min(3, k * 0.42));
  for (let i = 0; i < flatDots.length; i += 2) {
    const [x, y] = at(flatDots[i] / 100, flatDots[i + 1] / 100);
    if (x > -4 && x < w + 4 && y > -4 && y < h + 4) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
  const [hx, hy] = at(28.96, 41.01);
  cities.forEach((c, i) => {
    const [x, y] = at(c.lon, c.lat);
    g.strokeStyle = i === chosen ? '#F8E71C' : '#5EC2E6'; g.lineWidth = i === chosen ? 2.5 : 1.5;
    g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + x) / 2, Math.min(hy, y) - Math.abs(x - hx) * 0.22, x, y); g.stroke();
  });
  g.font = '600 13px Inter, sans-serif';
  const used = [];
  cities.forEach((c, i) => {
    const [x, y] = at(c.lon, c.lat);
    g.fillStyle = '#F8E71C'; g.beginPath(); g.arc(x, y, 4 + Math.min(8, Math.sqrt(c.count) * 1.4), 0, 7); g.fill();
    const tw = g.measureText(c.name).width;
    const bx = x + 13 + tw > w ? x - tw - 13 : x + 13;
    const box = [bx, y - 9, bx + tw, y + 9];
    if (i !== chosen && used.some((u) => box[0] < u[2] + 4 && box[2] > u[0] - 4 && box[1] < u[3] && box[3] > u[1])) return;
    used.push(box);
    g.fillStyle = '#fff'; g.fillText(c.name, bx, y + 4.5);
  });
}

/* ---------- Senin yolun nereye çıkar? ---------- */
async function setupPaths() {
  const [users, jobs] = await Promise.all([usersReady, jobsReady]);
  const options = FIELDS.map((f) => ({
    field: f,
    people: users.map((u) => [score(u, f), u]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, u]) => u),
    jobs: jobs.map((j) => [score(j, f), j]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, j]) => j)
  })).filter((o) => o.people.length || o.jobs.length);
  if (!options.length) { $('paths').hidden = true; return; }
  $('interestList').innerHTML = options.map((o, i) => `<button type="button" class="interest" data-i="${i}" aria-pressed="false">${o.field.name}</button>`).join('');
  $('interestList').addEventListener('click', (e) => {
    const b = e.target.closest('.interest'); if (!b) return;
    document.querySelectorAll('.interest').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    showPath(options[Number(b.dataset.i)]);
  });
}

function showPath({ field, people, jobs }) {
  const towns = tally(people, (u) => tr(u.city));
  const firms = tally(people, (u) => u.company);
  const box = $('route');
  box.hidden = false;
  let line = '';
  if (people.length) {
    line = `${field.name} yolunda ${people.length} mezun var.`;
    if (towns.length) line += towns.length > 1 ? ` En çok ${plural(towns.map((t) => t[0]))} şehirlerindeler.` : ` ${towns[0][0]} şehrindeler.`;
  } else line = `Bu yolda henüz kayıtlı mezun yok, ama açık ${jobs.length} ilan var.`;
  $('routeSummary').textContent = line;
  $('routePeople').innerHTML = people.length
    ? `<ul>${people.slice(0, 4).map((u) => `<li>${personRow(u)}</li>`).join('')}</ul><a class="text-link" href="/users">Rehberin tamamını aç</a>`
    : '<p class="quiet">Bu alanda çalışan bir mezunsan kayıt ol, öğrenciler seni burada bulsun.</p>';
  $('routeJobs').innerHTML = jobs.length
    ? `<ul>${jobs.slice(0, 4).map(jobRow).join('')}</ul><a class="text-link" href="/jobs">Bütün ilanları aç</a>`
    : jobsFailed ? '<p class="quiet">İlanlar şu an yüklenemedi.</p>' : '<p class="quiet">Şu an bu alana uyan açık ilan yok. <a class="text-link" href="/jobs">Diğer ilanlara bak</a></p>';
  drawRoute(firms.slice(0, 4));
}

const jobRow = (j) => `<li><a class="job-row" href="/jobs/${encodeURIComponent(j.id)}"><strong>${esc(j.title)}</strong><small>${esc([j.companyName, tr(j.location)].filter(Boolean).join(', '))}</small></a></li>`;

/** Kapıdan çıkıp gerçek şirketlere ayrılan yol. */
function drawRoute(firms) {
  const svg = $('routeLine');
  svg.style.display = firms.length ? '' : 'none';
  if (!firms.length) return;
  const w = svg.clientWidth || 600; const h = svg.clientHeight || 190;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const narrow = w < 560; const mid = h / 2; const fork = w * (narrow ? 0.3 : 0.42); const end = w * (narrow ? 0.48 : 0.7);
  const gap = h / firms.length;
  let html = `<path class="gate-mark" d="M0 ${mid + 22}V${mid - 14}h6v-6h8v6h6v-6h8v6h6v-6h8v6h6v36H32V${mid + 8}a8 8 0 1 0-16 0v14z"/>`;
  html += `<path class="draw" pathLength="1" d="M58 ${mid}C${fork * 0.6} ${mid - 26} ${fork * 0.8} ${mid + 22} ${fork} ${mid}"/>`;
  firms.forEach(([name, n], i) => {
    const y = gap * (i + 0.5);
    const room = Math.floor((w - end - 14) / 8.6);
    const label = name.length > room ? `${name.slice(0, room - 1)}…` : name;
    html += `<path class="draw late" pathLength="1" d="M${fork} ${mid}C${(fork + end) / 2} ${mid} ${(fork + end) / 2} ${y} ${end} ${y}"/>
      <circle cx="${end}" cy="${y}" r="6" fill="#F8E71C" stroke="#0A0A0A" stroke-width="2"/>
      <text x="${end + 16}" y="${y + 1}">${esc(label)}</text><text class="sub" x="${end + 16}" y="${y + 17}">${n} mezun</text>`;
  });
  svg.innerHTML = html;
  if (calm.matches || !svg.animate) return;
  svg.querySelectorAll('.draw').forEach((p) => {
    p.style.strokeDasharray = '1';
    p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 520, delay: p.classList.contains('late') ? 380 : 0, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'both' });
  });
}

/* ---------- Mezun ağı ---------- */
const MAX_NODES = 72;
async function setupNetwork() {
  const all = await usersReady;
  if (all.length < 2) { $('network').hidden = true; return; }
  const users = all.slice(0, MAX_NODES);
  if (all.length > users.length) $('networkNote').textContent = `${all.length} mezundan ${users.length} tanesi burada. Hepsi rehberde.`;
  const field = $('field'); const card = $('who');
  const nodes = users.map((u, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'node'; b.dataset.i = i;
    b.setAttribute('aria-label', `${u.name}, ${workLine(u)}`); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = face(u);
    field.append(b);
    return b;
  });
  const groupers = {
    year: (u) => (u.graduationYear ? String(u.graduationYear) : null),
    company: (u) => u.company || null,
    field: (u) => fieldOf(u.role)
  };
  let mode = 'year';

  function close() { card.hidden = true; nodes.forEach((n) => n.setAttribute('aria-expanded', 'false')); }

  function layout() {
    close();
    const width = field.clientWidth; const phone = width < 560;
    const size = phone ? 46 : 52; const step = size + (phone ? 7 : 9);
    const pick = groupers[mode];
    let groups = tally(users, pick).map(([name]) => ({ name, list: users.map((u, i) => [u, i]).filter(([u]) => pick(u) === name).map(([, i]) => i) }));
    if (mode === 'year') groups.sort((a, b) => Number(b.name) - Number(a.name));
    const rest = users.map((u, i) => [u, i]).filter(([u]) => !pick(u)).map(([, i]) => i);
    // Tek kişilik şirketler ekranı doldurmasın
    if (mode !== 'year' && groups.length > 10) { rest.unshift(...groups.slice(10).flatMap((g) => g.list)); groups = groups.slice(0, 10); }
    if (rest.length) groups.push({ name: mode === 'year' ? 'Yılı belirtilmemiş' : mode === 'company' ? 'Diğer' : 'Diğer alanlar', list: rest });
    field.querySelectorAll('.cluster-name').forEach((n) => n.remove());
    let x = 0; let y = 0; let rowH = 0;
    const gapX = phone ? 22 : 40;
    for (const g of groups) {
      const n = g.list.length;
      const maxCols = Math.max(1, Math.floor((width + step - size) / step));
      const cols = Math.min(maxCols, Math.max(phone ? 2 : 3, Math.ceil(Math.sqrt(n * 1.7))));
      const gw = Math.min(width, Math.max(cols * step, phone ? 140 : 168));
      const gh = 52 + Math.ceil(n / cols) * step;
      if (x > 0 && x + gw > width) { x = 0; y += rowH + 34; rowH = 0; }
      const label = document.createElement('div');
      label.className = 'cluster-name'; label.style.transform = `translate(${x}px, ${y}px)`; label.style.maxWidth = `${gw}px`;
      label.innerHTML = `${esc(g.name)}<small>${n} mezun</small>`;
      field.append(label);
      g.list.forEach((i, k) => {
        const row = Math.floor(k / cols);
        const nx = x + (k % cols) * step + (row % 2 && cols * step + step / 2 <= width - x ? step / 2 : 0);
        const depth = phone ? 0 : ((i * 37) % 5) * 5;
        nodes[i].style.width = nodes[i].style.height = `${size}px`;
        nodes[i].style.transform = `translate3d(${nx}px, ${y + 56 + row * step}px, ${calm.matches ? 0 : depth}px)`;
        nodes[i].style.transitionDelay = `${(k % 12) * 14}ms`;
        nodes[i].dataset.x = nx; nodes[i].dataset.y = y + 56 + row * step;
      });
      x += gw + gapX; rowH = Math.max(rowH, gh);
    }
    field.style.height = `${y + rowH + 10}px`;
  }

  $('groupSwitch').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    mode = b.dataset.mode;
    $('groupSwitch').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    layout();
  });
  field.addEventListener('click', (e) => {
    const b = e.target.closest('.node'); if (!b) return;
    const open = b.getAttribute('aria-expanded') === 'true';
    close(); if (open) return;
    const u = users[Number(b.dataset.i)];
    const where = [tr(u.department), u.graduationYear, tr(u.city)].filter(Boolean).join(', ');
    card.innerHTML = `<strong>${esc(u.name)}</strong><p>${esc(workLine(u))}<br>${esc(where)}</p><a class="text-link" href="/users/${encodeURIComponent(u.id)}">Profilini aç</a>`;
    card.hidden = false; b.setAttribute('aria-expanded', 'true');
    const x = Number(b.dataset.x); const y = Number(b.dataset.y);
    card.style.left = `${Math.max(0, Math.min(x - 100, field.clientWidth - 268))}px`;
    card.style.top = `${y + 62}px`;
    b.after(card); // klavyeyle sıradaki durak kartın bağlantısı olsun
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || card.hidden) return;
    const from = field.querySelector('.node[aria-expanded="true"]'); close(); if (from) from.focus();
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('#field')) close(); });
  if (!calm.matches && window.matchMedia('(hover: hover)').matches) {
    $('network').addEventListener('pointermove', (e) => {
      const r = field.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -3; const ry = ((e.clientX - r.left) / r.width - 0.5) * 5;
      field.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    }, { passive: true });
  }
  layout();
  let lastW = field.clientWidth;
  new ResizeObserver(() => { if (Math.abs(field.clientWidth - lastW) > 2) { lastW = field.clientWidth; layout(); } }).observe(field);
}

/* ---------- Pano ---------- */
async function setupBoard() {
  const [jobs, news] = await Promise.all([jobsReady, newsReady]);
  $('jobBoard').innerHTML = jobs.length ? `<ul>${jobs.slice(0, 5).map(jobRow).join('')}</ul>` : `<p class="quiet">${jobsFailed ? 'İlanlar şu an yüklenemedi. Sayfayı yenileyip tekrar dene.' : 'Şu an açık ilan yok.'}</p>`;
  $('newsBoard').innerHTML = news.length
    ? `<ul>${news.slice(0, 3).map((a) => `<li class="note"><h3>${esc(a.title)}</h3><p>${esc(a.content)}</p></li>`).join('')}</ul>`
    : '<p class="quiet">Yayında duyuru yok.</p>';
}

/* ---------- 3B sahne ---------- */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const fade = (p, a, b) => clamp01((p - a) / (b - a));

function dropScene() {
  if (scene) { scene.dispose(); scene = null; }
  root.classList.remove('scene', 'scene-ready');
  [$('intro'), $('atlas'), $('threshold')].forEach((el) => { el.style.opacity = ''; el.style.transform = ''; });
  dotsReady.then((d) => { flatDots = d; drawFlatMap(); });
}

async function setupScene() {
  if (!root.classList.contains('scene')) { dropScene(); return; }
  const journey = $('journey'); const canvas = $('gateCanvas'); const stage = journey.querySelector('.stage');
  const intro = $('intro'); const atlas = $('atlas'); const threshold = $('threshold'); const labels = $('globeLabels'); const scrim = $('scrim');
  let progress = 0; let hovered = -1; let tags = [];

  const read = () => {
    const r = journey.getBoundingClientRect();
    progress = clamp01((74 - r.top) / Math.max(1, r.height - stage.offsetHeight));
    // Yazılar kaydırmaya bağlıdır, 3B dosyası gelmese de çalışır
    const out = 1 - fade(progress, 0.08, 0.22); const inn = fade(progress, 0.62, 0.74);
    intro.style.opacity = out; intro.style.transform = `translateY(${(1 - out) * -30}px)`; intro.classList.toggle('live', out > 0.5);
    threshold.style.opacity = Math.min(fade(progress, 0.28, 0.36), 1 - fade(progress, 0.5, 0.58));
    atlas.style.opacity = inn; atlas.classList.toggle('live', inn > 0.5);
    scrim.classList.toggle('low', progress > 0.6);
    scrim.classList.toggle('mid', progress > 0.2 && progress <= 0.6);
    scrim.style.opacity = Math.max(out, inn, Number(threshold.style.opacity));
    if (scene) { scene.setProgress(progress); scene.setInteractive(inn > 0.5); }
  };
  window.addEventListener('scroll', read, { passive: true });
  window.addEventListener('resize', read);
  read();

  const toGlobe = (smooth) => window.scrollTo({ top: journey.offsetTop + (journey.offsetHeight - stage.offsetHeight) * 0.94 - 74, behavior: smooth ? 'smooth' : 'auto' });
  $('toCities').addEventListener('click', (e) => { if (!root.classList.contains('scene')) return; e.preventDefault(); toGlobe(true); });
  atlas.addEventListener('focusin', () => { if (root.classList.contains('scene') && progress < 0.8) toGlobe(false); });
  intro.addEventListener('focusin', () => { if (root.classList.contains('scene') && progress > 0.22) window.scrollTo({ top: 0 }); });

  // Önce yazı ve düğmeler, sonra 3B
  await new Promise((done) => ('requestIdleCallback' in window ? requestIdleCallback(done, { timeout: 900 }) : setTimeout(done, 250)));
  try {
    const { createGateScene } = await import('/js/gate-scene.js');
    const phone = window.matchMedia('(pointer: coarse), (max-width: 760px)').matches;
    scene = createGateScene(canvas, {
      lowPower: phone || (navigator.hardwareConcurrency || 8) <= 4,
      onPick: (i) => chooseCity(i, { spin: false }),
      onHover: (i) => { hovered = i; },
      onLost: dropScene,
      onFrame: (p, project, list) => {
        const show = p > 0.6; const placed = [];
        tags.forEach((tag, i) => {
          const s = show ? project(list[i]) : null;
          const front = s && s.facing > 0.18; const forced = i === chosen || i === hovered;
          let ok = front && (forced || i < 7);
          if (ok && !forced && placed.some((q) => Math.abs(q.x - s.x) < 92 && Math.abs(q.y - s.y) < 24)) ok = false;
          if (ok) { placed.push(s); tag.style.transform = `translate(${s.x + 8}px, ${s.y - 12}px)`; }
          tag.style.opacity = ok ? 1 : 0; tag.classList.toggle('on', forced);
        });
      }
    });
  } catch (err) {
    console.warn('3B sahne açılamadı, sayfa fotoğrafla devam ediyor.', err);
    dropScene();
    return;
  }
  read(); scene.jump(progress);
  if (window.matchMedia('(hover: hover)').matches) {
    stage.addEventListener('pointermove', (e) => scene && scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1), { passive: true });
  }
  let seen = true;
  const sync = () => { if (!scene) return; if (seen && !document.hidden) scene.start(); else scene.stop(); };
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; sync(); }).observe(stage);
  document.addEventListener('visibilitychange', sync);
  sync();
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('scene-ready')));
  window.__gateStats = () => scene && scene.stats();

  const dots = await dotsReady; if (scene && dots) scene.setLand(dots);
  await citiesReady;
  if (scene && cities.length) {
    scene.setCities(cities);
    labels.innerHTML = cities.map((c) => `<span>${esc(c.name)}</span>`).join('');
    tags = [...labels.children];
  }
}

const citiesReady = setupCities();
setupScene();
setupPaths();
setupNetwork();
setupBoard();
reduced.addEventListener('change', () => { root.classList.toggle('calm', calm.matches); if (calm.matches && scene) dropScene(); });

const sceneSwitch = $('sceneSwitch');
const sceneOn = root.classList.contains('scene');
sceneSwitch.textContent = sceneOn ? 'Hareketi kapat' : '3B sahneyi aç';
sceneSwitch.addEventListener('click', () => {
  try { localStorage.setItem('scene', sceneOn ? 'off' : 'on'); } catch { return; }
  window.scrollTo(0, 0);
  window.location.reload();
});
window.addEventListener('resize', drawFlatMap);
if (document.fonts) document.fonts.ready.then(drawFlatMap);

/* ---------- Menü ve hata penceresi ---------- */
const toggle = $('mobileToggle');
toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String($('navLinks').classList.toggle('active'))));

const params = new URLSearchParams(window.location.search);
if (params.has('error')) {
  const box = $('errorGuardianModal'); const status = params.get('error') || '404';
  $('errorModalTitle').textContent = status.startsWith('5') ? 'Sunucuda bir sorun oldu' : 'Aradığın sayfa yok';
  $('errorModalReason').textContent = params.get('reason') || (status.startsWith('5') ? 'Birkaç dakika sonra yeniden dene.' : 'Adres değişmiş ya da yanlış yazılmış olabilir.');
  $('errorModalPath').textContent = params.get('route') || params.get('path') || '';
  box.style.display = 'flex';
  const close = () => { box.style.display = 'none'; window.history.replaceState({}, document.title, window.location.pathname); };
  $('errorModalClose').addEventListener('click', close);
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  $('errorModalClose').focus();
}
