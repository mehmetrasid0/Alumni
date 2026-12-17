/** Duyurular: sabitlenenler üstte, gerisi yayımlandığı aya göre. Yetkililer buradan düzenler ve siler. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = window.People.esc;
  const TOPICS = { event: 'Etkinlik', career: 'Kariyer', academic: 'Akademik', networking: 'Tanışma', general: 'Genel' };
  const STATUS = { draft: 'Taslak', archived: 'Arşiv' };
  const low = (v, otherwise) => String(v || otherwise).toLowerCase();
  let items = null;

  function rights(a) {
    const auth = window.__AUTH_STATE__ || {};
    const me = auth.user && (auth.user.userId || auth.user.id);
    return auth.role === 'admin' || (auth.role === 'coordinator' && me && String(a.authorId) === String(me));
  }

  function row(a) {
    const date = new Date(a.createdAt);
    const day = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const tags = [TOPICS[low(a.category, 'general')] || a.category, low(a.priority, 'medium') === 'urgent' ? 'Acil' : '', STATUS[low(a.status, 'published')] || ''].filter(Boolean);
    const id = encodeURIComponent(a.id);
    return `<li class="news">
      <div><h3><a href="/announcements/${id}">${esc(a.title)}</a></h3>
        <p class="excerpt">${esc(a.content)}</p>
        <p class="meta">${tags.map((t) => `<span class="tag${t === 'Acil' ? ' urgent' : ''}">${esc(t)}</span>`).join('')}<span>${esc([a.author, day].filter(Boolean).join(', '))}</span></p></div>
      ${rights(a) ? `<div class="row-tools"><a class="btn-ch-white" href="/announcements/${id}/edit">Düzenle</a><button type="button" class="btn-ch-white" data-delete="${esc(a.id)}">Sil</button></div>` : ''}
    </li>`;
  }

  function draw() {
    if (!items) return;
    const q = foldText($('searchInput').value.trim());
    const topic = $('filterCategory').value;
    const status = $('filterStatus').value;
    const list = items.filter((a) => (!topic || low(a.category, 'general') === topic) && (!status || low(a.status, 'published') === status)
      && (!q || [a.title, a.content, a.author].some((v) => v && foldText(v).includes(q))))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const groups = new Map();
    for (const a of list) {
      const key = a.pinned ? 'Sabitlenen' : new Date(a.createdAt).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
      groups.set(key, [...(groups.get(key) || []), a]);
    }
    const ordered = [...groups].sort((a, b) => (b[0] === 'Sabitlenen') - (a[0] === 'Sabitlenen'));
    $('resultLine').textContent = `${list.length} duyuru`;
    $('announcementGroups').setAttribute('aria-busy', 'false');
    $('announcementGroups').innerHTML = list.length
      ? ordered.map(([name, rows]) => `<section class="term"><h2 class="words">${esc(name)}</h2><ul class="news-list">${rows.map(row).join('')}</ul></section>`).join('')
      : `<div class="dir-empty"><h2>${items.length ? 'Bu aramaya uyan duyuru yok' : 'Henüz duyuru yok'}</h2><p>${items.length ? 'Aramayı kısaltmayı ya da başka bir konu seçmeyi dene.' : 'Yeni bir duyuru yayımlandığında burada görünecek.'}</p></div>`;
  }

  async function load() {
    try {
      const json = await (await fetch('/api/announcements')).json();
      if (!json.success) throw new Error(json.error || 'yanıt alınamadı');
      items = json.data;
      const used = [...new Set(items.map((a) => low(a.category, 'general')))];
      const keep = $('filterCategory').value;
      $('filterCategory').innerHTML = '<option value="">Bütün konular</option>' + used.map((k) => `<option value="${esc(k)}">${esc(TOPICS[k] || k)}</option>`).join('');
      $('filterCategory').value = used.includes(keep) ? keep : '';
      draw();
    } catch (err) {
      $('announcementGroups').setAttribute('aria-busy', 'false');
      $('resultLine').textContent = 'Duyurular yüklenemedi. Sayfayı yenileyip tekrar dene.';
    }
  }

  function staff(auth) {
    const on = !!auth && (auth.role === 'admin' || auth.role === 'coordinator');
    $('staffTools').hidden = !on;
    $('filterStatus').hidden = !on;
    draw();
  }

  $('searchInput').addEventListener('input', draw);
  $('filterCategory').addEventListener('change', draw);
  $('filterStatus').addEventListener('change', draw);
  $('announcementGroups').addEventListener('click', async (e) => {
    const button = e.target.closest('[data-delete]');
    if (!button) return;
    const item = items.find((a) => String(a.id) === button.dataset.delete);
    if (!window.confirm(`"${item.title}" duyurusu silinsin mi? Bu işlem geri alınamaz.`)) return;
    button.disabled = true;
    try {
      const json = await (await fetch(`/api/announcements/${encodeURIComponent(item.id)}`, { method: 'DELETE' })).json();
      if (!json.success) throw new Error(json.error || json.message);
      await load();
    } catch (err) {
      button.disabled = false;
      $('resultLine').textContent = `Duyuru silinemedi. ${err.message || ''}`;
    }
  });

  if (window.__AUTH_STATE__) staff(window.__AUTH_STATE__);
  document.addEventListener('auth:ready', (e) => staff(e.detail));
  load();
}());
