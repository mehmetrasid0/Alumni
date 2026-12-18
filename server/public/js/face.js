/**
 * Kişilerin her sayfada aynı görünmesi için ortak yardımcılar: window.People
 * Fotoğrafı olmayan kişiye başkasının yüzü konmaz. Baş harfleri, adından gelen renk ve kemer deseniyle çizilir.
 */
(function () {
  var TR = {
    istanbul: 'İstanbul', izmir: 'İzmir', london: 'Londra', dublin: 'Dublin', berlin: 'Berlin', munich: 'Münih', paris: 'Paris',
    'new york': 'New York', cologne: 'Köln', vienna: 'Viyana', zurich: 'Zürih', brussels: 'Brüksel', copenhagen: 'Kopenhag',
    turkey: 'Türkiye', germany: 'Almanya', ireland: 'İrlanda', 'united kingdom': 'Birleşik Krallık', 'united states': 'ABD', netherlands: 'Hollanda', international: '',
    'information systems (ybs)': 'Yönetim Bilişim Sistemleri', 'management information systems': 'Yönetim Bilişim Sistemleri',
    'management information systems (ybs)': 'Yönetim Bilişim Sistemleri', 'public finance': 'Maliye', 'international relations': 'Siyaset Bilimi ve Uluslararası İlişkiler',
    'computer engineering': 'Bilgisayar Mühendisliği', 'software engineering': 'Yazılım Mühendisliği',
    'industrial engineering': 'Endüstri Mühendisliği', 'electrical & electronics': 'Elektrik Elektronik',
    'business administration': 'İşletme', economics: 'İktisat',
    bachelor: 'Lisans', master: 'Yüksek lisans', phd: 'Doktora', associate: 'Ön lisans'
  };
  var ROLES = { student: 'Öğrenci', alumni: 'Mezun', coordinator: 'Koordinatör', admin: 'Yönetici' };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tr(value) {
    var key = String(value == null ? '' : value).replace(/İ/g, 'i').toLowerCase().trim();
    if (Object.prototype.hasOwnProperty.call(TR, key)) return TR[key];
    if (key.indexOf(', ') > 0) return String(value).split(', ').map(tr).filter(Boolean).join(', ');
    return String(value == null ? '' : value).trim();
  }
  function hash(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    var letters = ((parts[0] || '')[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '');
    return letters.toLocaleUpperCase('tr');
  }
  var safe = function (url) { return /^(https?:\/\/|\/(?!\/))/i.test(String(url || '')) ? url : null; };

  function inner(person) {
    var photo = safe(person.avatarUrl);
    return photo ? '<img src="' + esc(photo) + '" alt="" loading="lazy">' : '<b aria-hidden="true">' + esc(initials(person.name)) + '</b>';
  }
  function face(person, className) {
    var h = hash(String(person.name || ''));
    return '<span class="face-slot ' + (className || '') + '"><span class="face" data-tone="' + (h % 7) + '" data-mark="' + ((h >>> 8) % 6) + '">' + inner(person) + '</span></span>';
  }
  function roleLabel(role) { return ROLES[String(role || '').toLowerCase()] || 'Üye'; }
  function workLine(person) {
    return [person.role, person.company].filter(Boolean).join(', ') || (person.userRole === 'student' ? 'YBS öğrencisi' : 'Mezun');
  }
  function row(person) {
    return '<a class="person" href="/users/' + encodeURIComponent(person.id) + '">' + face(person) +
      '<span><strong>' + esc(person.name) + '</strong><small>' + esc(workLine(person)) + '</small></span></a>';
  }

  // Sunucuda çizilen sayfadaki <div data-face="Ad Soyad"> kutuları
  document.querySelectorAll('[data-face]').forEach(function (box) {
    var h = hash(box.dataset.face);
    box.classList.add('face'); box.dataset.tone = h % 7; box.dataset.mark = (h >>> 8) % 6;
    box.innerHTML = inner({ name: box.dataset.face });
  });

  window.People = { esc: esc, tr: tr, face: face, roleLabel: roleLabel, workLine: workLine, row: row };
})();
