/**
 * Üst menü: GET /api/users/navigation cevabına göre rolün bağlantılarını, site aramasını
 * ve hesap menüsünü çizer. Geniş ekranda hesap bağlantıları adın altında açılır,
 * dar ekranda bütün bağlantılar tek listede durur.
 */
(function () {
  var GUEST = [
    { label: 'Mezunlar', href: '/users' }, { label: 'Akademisyenler', href: '/academics' }, { label: 'Harita', href: '/map' },
    { label: 'İlanlar', href: '/jobs' }, { label: 'Duyurular', href: '/announcements' },
    { label: 'Hakkında', href: '/about' }, { label: 'Kayıt ol', href: '/register', isCta: true }
  ];
  var ACCOUNT = ['/applications', '/profile'];
  var ROLES = { student: 'Öğrenci', alumni: 'Mezun', coordinator: 'Koordinatör', admin: 'Yönetici' };

  var esc = function (s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  function isActive(href) {
    var path = window.location.pathname.replace(/\/+$/, '') || '/';
    if (path === href) return true;
    if (href === '/users') return path === '/alumni' || path === '/user' || /^\/users\/(?!create|new)/.test(path);
    if (href === '/jobs') return /^\/jobs\/(?!create)/.test(path);
    if (href === '/announcements') return path === '/announcement' || /^\/announcements\/(?!create)/.test(path);
    return href === '/applications' && path === '/application';
  }
  function link(item) {
    var active = isActive(item.href);
    return '<li><a href="' + esc(item.href) + '" class="' + (item.isCta ? 'nav-cta' : '') + (active ? ' active' : '') + '"' + (active ? ' aria-current="page"' : '') + '>' + esc(item.label) + '</a></li>';
  }

  async function render() {
    var nav = document.getElementById('navLinks');
    if (!nav) return;
    var payload = { authenticated: false, role: 'guest', items: GUEST, user: null };
    try {
      var res = await fetch('/api/users/navigation', { credentials: 'same-origin' });
      var json = res.ok ? await res.json() : null;
      if (json && json.success && Array.isArray(json.items)) payload = json;
    } catch (e) { /* bağlantı yoksa ziyaretçi menüsü kalır */ }

    window.__AUTH_STATE__ = payload;
    nav.setAttribute('data-nav-role', payload.role || 'guest');
    var user = payload.authenticated ? payload.user : null;
    var inAccount = function (item) { return Boolean(user) && ACCOUNT.indexOf(item.href) > -1; };
    var plain = payload.items.filter(function (i) { return !inAccount(i) && !i.isCta && i.href !== '/about'; });
    var about = user ? [] : payload.items.filter(function (i) { return i.href === '/about'; });
    var cta = payload.items.filter(function (i) { return i.isCta && !inAccount(i); });

    var html = plain.concat(about).map(link).join('') +
      '<li><button type="button" class="nav-search" data-open-search><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m20.5 20.5-5-5"/></svg><span>Sitede ara</span></button></li>';
    if (user) {
      var name = String(user.name || user.email);
      html += cta.map(link).join('') +
        '<li class="nav-account" id="navAuthSlot"><button type="button" id="navAccountBtn" aria-expanded="false" aria-controls="navAccountMenu"><span class="nav-name">' + esc(name.split(' ')[0]) + '</span><small>' + esc(ROLES[payload.role] || 'Üye') + '</small></button>' +
        '<ul id="navAccountMenu">' + payload.items.filter(inAccount).map(function (i) { return link({ label: i.label, href: i.href }); }).join('') +
        '<li><button type="button" id="navLogoutBtn">Çıkış yap</button></li></ul></li>';
    } else {
      html += '<li id="navAuthSlot"><a href="/login" class="nav-login' + (window.location.pathname === '/login' ? ' active' : '') + '">Giriş yap</a></li>' + cta.map(link).join('');
    }
    nav.innerHTML = html;

    var button = document.getElementById('navAccountBtn');
    if (button) {
      button.addEventListener('click', function () {
        button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
      });
      document.getElementById('navLogoutBtn').addEventListener('click', async function (e) {
        e.target.disabled = true;
        e.target.textContent = 'Çıkılıyor';
        try { await fetch('/api/users/logout', { method: 'POST', credentials: 'same-origin' }); } catch (err) { /* yine de çıkış sayfasına git */ }
        window.location.href = '/login?loggedOut=1';
      });
    }
    document.dispatchEvent(new CustomEvent('auth:ready', { detail: payload }));
  }

  function closeAccount(refocus) {
    var button = document.getElementById('navAccountBtn');
    if (!button || button.getAttribute('aria-expanded') !== 'true') return;
    button.setAttribute('aria-expanded', 'false');
    if (refocus) button.focus();
  }

  var toggle = document.getElementById('mobileToggle');
  if (toggle) {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'navLinks');
    toggle.addEventListener('click', function () {
      toggle.setAttribute('aria-expanded', String(document.getElementById('navLinks').classList.toggle('active')));
    });
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-account')) closeAccount(false);
    if (e.target.closest('[data-open-search]')) openSearch();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAccount(true);
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  });

  // Arama penceresi ilk açılışta yüklenir
  var loading = null;
  function openSearch() {
    if (window.SiteSearch) { window.SiteSearch.open(); return; }
    loading = loading || new Promise(function (done, fail) {
      var script = document.createElement('script');
      script.src = '/js/site-search.js'; script.onload = done; script.onerror = fail;
      document.body.append(script);
    });
    loading.then(function () { window.SiteSearch.open(); }, function () { loading = null; });
  }

  window.initAuthNavbarRefresh = render;
  render();
})();
