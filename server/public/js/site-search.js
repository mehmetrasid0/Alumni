/**
 * Sitede arama (Ctrl+K): mezunlar, akademisyenler, ilanlar, duyurular ve sayfalar tek kutuda.
 * Yalnızca ziyaretçinin zaten görebildiği API cevaplarını kullanır.
 */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var fold = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ıİ]/g, 'i').toLowerCase().trim(); };
  var PAGES = [
    ['Mezun rehberi', '/users'], ['Akademisyenler', '/academics'], ['Mezun haritası', '/map'], ['İlanlar', '/jobs'],
    ['Duyurular', '/announcements'], ['Hakkında', '/about'], ['Profilim', '/profile'], ['Başvurularım', '/applications']
  ];
  var get = function (url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { return j.data || []; }).catch(function () { return []; });
  };

  var dialog = document.createElement('dialog');
  dialog.className = 'site-search';
  dialog.setAttribute('aria-label', 'Sitede ara');
  dialog.innerHTML = '<form method="dialog" class="site-search-bar"><input type="search" id="siteSearchInput" placeholder="Kişi, şirket, ilan ya da sayfa" aria-label="Sitede ara" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="siteSearchList" aria-autocomplete="list"><button type="button" data-close>Kapat</button></form><div id="siteSearchList" role="listbox" aria-label="Sonuçlar"></div>';
  document.body.append(dialog);
  var input = dialog.querySelector('input');
  var list = dialog.querySelector('#siteSearchList');
  var data = null;
  var current = 0;

  function load() {
    if (data) return;
    data = [];
    Promise.all([get('/api/users'), get('/api/academics'), get('/api/jobs'), get('/api/announcements?status=published')]).then(function (r) {
      data = [
        { title: 'Kişiler', items: r[0].map(function (u) { return { name: u.name, note: [u.role, u.company].filter(Boolean).join(', '), href: '/users/' + encodeURIComponent(u.id), more: [u.department, u.city, u.graduationYear, (u.skills || []).join(' ')].join(' ') }; }) },
        { title: 'Akademisyenler', items: r[1].map(function (a) { return { name: a.title + ' ' + a.name, note: a.duty || '', href: '/academics#a' + a.id, more: (a.projects || []).map(function (p) { return p.name; }).join(' ') }; }) },
        { title: 'İlanlar', items: r[2].map(function (j) { return { name: j.title, note: [j.companyName, window.People.tr(j.location)].filter(Boolean).join(', '), href: '/jobs/' + encodeURIComponent(j.id), more: (j.skills || []).join(' ') }; }) },
        { title: 'Duyurular', items: r[3].map(function (n) { return { name: n.title, note: '', href: '/announcements/' + encodeURIComponent(n.id), more: n.content }; }) }
      ];
      draw();
    });
  }

  function draw() {
    var words = fold(input.value).split(/\s+/).filter(Boolean);
    var groups = [];
    if (words.length) {
      data.forEach(function (g) {
        var hits = g.items.map(function (item) {
          var name = fold(item.name); var all = name + ' ' + fold(item.note) + ' ' + fold(item.more);
          if (!words.every(function (w) { return all.indexOf(w) > -1; })) return null;
          return { item: item, rank: (name.indexOf(words[0]) === 0 ? 0 : name.indexOf(words[0]) > -1 ? 1 : 2) };
        }).filter(Boolean).sort(function (a, b) { return a.rank - b.rank; }).slice(0, 5).map(function (h) { return h.item; });
        if (hits.length) groups.push({ title: g.title, items: hits });
      });
    }
    var pages = PAGES.filter(function (p) { return !words.length || words.every(function (w) { return fold(p[0]).indexOf(w) > -1; }); }).map(function (p) { return { name: p[0], note: '', href: p[1] }; });
    if (pages.length) groups.push({ title: 'Sayfalar', items: pages });
    current = 0;
    var n = 0;
    list.innerHTML = groups.map(function (g) {
      return '<div role="group" aria-label="' + esc(g.title) + '"><h3>' + esc(g.title) + '</h3>' + g.items.map(function (i) {
        return '<a role="option" id="ss' + n++ + '" tabindex="-1" href="' + esc(i.href) + '"><strong>' + esc(i.name) + '</strong>' + (i.note ? '<small>' + esc(i.note) + '</small>' : '') + '</a>';
      }).join('') + '</div>';
    }).join('') || '<p>Sonuç yok. Adı, şirketi ya da şehri daha kısa yazmayı dene.</p>';
    mark();
  }
  function mark() {
    var options = list.querySelectorAll('[role=option]');
    options.forEach(function (o, i) { o.setAttribute('aria-selected', String(i === current)); });
    if (options[current]) { input.setAttribute('aria-activedescendant', options[current].id); options[current].scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  }

  input.addEventListener('input', draw);
  dialog.addEventListener('keydown', function (e) {
    var options = list.querySelectorAll('[role=option]');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (options.length) current = (current + (e.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
      mark();
    } else if (e.key === 'Enter' && e.target === input) {
      e.preventDefault();
      if (options[current]) options[current].click();
    }
  });
  list.addEventListener('click', function (e) { if (e.target.closest('a')) dialog.close(); });
  dialog.addEventListener('click', function (e) { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });

  window.SiteSearch = {
    open: function () {
      if (dialog.open) return;
      load(); input.value = ''; draw(); dialog.showModal(); input.focus();
    }
  };
})();
