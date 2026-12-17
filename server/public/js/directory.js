/** Mezun rehberi: /api/users listesini dönem, şirket ya da şehre göre gruplar. */
(function () {
  const $ = (id) => document.getElementById(id);
  const { esc, tr, face, workLine } = window.People;
  const query = new URLSearchParams(window.location.search);
  const state = { tab: query.get('tab') === 'student' ? 'student' : 'alumni', group: 'year', users: null, member: false };
  $('searchInput').value = query.get('q') || '';

  const skillHit = (u, q) => (u.skills || []).some((s) => foldText(s).includes(q));
  function matches(u, q) {
    return !q || [u.name, u.role, u.company, u.city, tr(u.city), u.department, tr(u.department), u.email].some((v) => v && foldText(v).includes(q)) || skillHit(u, q);
  }
  const inTab = (u) => u.userRole === state.tab;

  function options(select, all, values, label = (v) => v) {
    const keep = select.value;
    select.innerHTML = `<option value="">${all}</option>` + values.map((v) => `<option value="${esc(v)}">${esc(label(v))}</option>`).join('');
    select.value = values.map(String).includes(keep) ? keep : '';
  }
  function fillFilters() {
    const list = state.users.filter(inTab);
    options($('filterDept'), 'Bütün bölümler', [...new Set(list.map((u) => tr(u.department)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr')));
    options($('filterYear'), state.tab === 'student' ? 'Bütün mezuniyet yılları' : 'Bütün dönemler', [...new Set(list.map((u) => u.graduationYear).filter(Boolean))].sort((a, b) => b - a));
    $('openOnly').hidden = !state.member || state.tab === 'student';
    if ($('openOnly').hidden) $('filterOpen').checked = false;
  }

  const noun = () => (state.tab === 'student' ? 'öğrenci' : 'mezun');
  function person(u) {
    const place = state.group === 'city' ? (u.graduationYear ? `${u.graduationYear} mezunu` : '') : tr(u.city);
    return `<li><a class="person" href="/users/${encodeURIComponent(u.id)}">${face(u)}<span><strong>${esc(u.name)}</strong><small>${esc(workLine(u))}</small>${place ? `<small>${esc(place)}</small>` : ''}${u.openToQuestions ? '<small class="open">Sorulara açık</small>' : ''}</span></a></li>`;
  }
  function grouped(list) {
    const pick = { year: (u) => u.graduationYear, company: (u) => u.company, city: (u) => tr(u.city) }[state.group];
    const map = new Map();
    const rest = [];
    for (const u of list) { const k = pick(u); if (k) map.set(k, [...(map.get(k) || []), u]); else rest.push(u); }
    let groups = [...map].map(([name, people]) => ({ name, people }));
    if (state.group === 'year') groups.sort((a, b) => b.name - a.name);
    else {
      groups.sort((a, b) => b.people.length - a.people.length || String(a.name).localeCompare(String(b.name), 'tr'));
      if (state.group === 'company') {
        const single = groups.filter((g) => g.people.length < 2);
        if (single.length > 1) { groups = groups.filter((g) => g.people.length > 1); groups.push({ name: groups.length ? 'Diğer şirketler' : 'Şirketler', people: single.flatMap((g) => g.people) }); }
      }
    }
    if (rest.length) groups.push({ name: { year: 'Yılı belirtilmemiş', company: 'Şirket belirtmemiş', city: 'Şehir belirtmemiş' }[state.group], people: rest });
    return groups;
  }

  function draw() {
    const box = $('groups');
    const params = new URLSearchParams();
    if (state.tab === 'student') params.set('tab', 'student');
    if ($('searchInput').value.trim()) params.set('q', $('searchInput').value.trim());
    window.history.replaceState(null, '', window.location.pathname + (params.size ? `?${params}` : ''));
    document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === state.tab)));
    document.querySelectorAll('#groupBy button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.group === state.group)));
    if (!state.users) return;
    box.setAttribute('aria-busy', 'false');

    const locked = state.tab === 'student' && !state.member;
    $('lists').hidden = locked;
    if (locked) {
      box.innerHTML = `<div class="dir-empty"><h2>Öğrenciler yalnızca üyelere görünür</h2><p>Öğrenci profilleri internete açık değil. Görmek için hesabınla giriş yap ya da öğrenci veya mezun hesabı aç.</p><div class="detail-actions"><a class="btn-ch-yellow" href="/login?redirect=${encodeURIComponent('/users?tab=student')}">Giriş yap</a><a class="btn-ch-white" href="/register">Hesap aç</a></div></div>`;
      return;
    }
    const q = foldText($('searchInput').value);
    const dept = $('filterDept').value; const year = $('filterYear').value; const open = $('filterOpen').checked;
    const list = state.users.filter((u) => inTab(u) && matches(u, q) && (!dept || tr(u.department) === dept) && (!year || String(u.graduationYear) === year) && (!open || u.openToQuestions));
    const filtering = q || dept || year || open;
    $('dirCount').textContent = list.length ? `${list.length} ${noun()}${filtering ? ' bulundu' : ''}` : '';
    $('groupBy').hidden = !list.length;
    if (!list.length) {
      box.innerHTML = filtering
        ? '<div class="dir-empty"><h2>Bu aramaya uyan kimse yok</h2><p>Daha kısa bir kelime dene ya da süzgeçleri kaldır.</p><button type="button" class="btn-ch-white" id="clearFilters">Aramayı temizle</button></div>'
        : `<div class="dir-empty"><h2>Henüz ${noun()} yok</h2><p>İlk kaydı sen yapabilirsin.</p><a class="btn-ch-yellow" href="/register?as=${state.tab}">Kayıt ol</a></div>`;
      return;
    }
    box.innerHTML = grouped(list).map((g) => `<section class="term"><h2${typeof g.name === 'number' ? '' : ' class="words"'}>${esc(g.name)}<small>${g.people.length} ${noun()}</small></h2><ul class="people">${g.people.map(person).join('')}</ul></section>`).join('');
  }

  async function load() {
    try {
      const res = await fetch('/api/users', { credentials: 'same-origin' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      state.users = json.data;
      $('countAlumni').textContent = state.users.filter((u) => u.userRole === 'alumni').length;
      fillFilters(); draw();
    } catch {
      $('groups').innerHTML = '<div class="dir-empty"><h2>Rehber şu an açılamıyor</h2><p>Bağlantını kontrol edip sayfayı yenile.</p></div>';
    }
  }

  document.addEventListener('auth:ready', (e) => {
    state.member = Boolean(e.detail.authenticated);
    $('adminAdd').hidden = e.detail.role !== 'admin';
    if (state.users) {
      if (state.member) $('countStudent').textContent = state.users.filter((u) => u.userRole === 'student').length;
      fillFilters(); draw();
    }
  });
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.tab = b.dataset.tab; if (state.users) fillFilters(); draw(); } });
  $('groupBy').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.group = b.dataset.group; draw(); } });
  $('searchInput').addEventListener('input', draw);
  ['filterDept', 'filterYear', 'filterOpen'].forEach((id) => $(id).addEventListener('change', draw));
  $('groups').addEventListener('click', (e) => {
    if (!e.target.closest('#clearFilters')) return;
    $('searchInput').value = ''; $('filterDept').value = ''; $('filterYear').value = ''; $('filterOpen').checked = false;
    draw(); $('searchInput').focus();
  });
  load().then(() => { if (state.member) $('countStudent').textContent = (state.users || []).filter((u) => u.userRole === 'student').length; });
})();
