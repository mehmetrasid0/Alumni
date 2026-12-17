/** Profilim: kendi bilgilerini düzenleme, dosya yükleme, role göre öneriler. */
(function () {
  const $ = (id) => document.getElementById(id);
  const { esc, tr, face, roleLabel, workLine } = window.People;
  const STATUS = { submitted: 'Gönderildi', under_review: 'İnceleniyor', shortlisted: 'Ön elemeyi geçti', interview_scheduled: 'Görüşme planlandı', accepted: 'Kabul edildi', rejected: 'Olumsuz', withdrawn: 'Geri çekildi' };
  const NEWS = { published: 'Yayında', draft: 'Taslak', archived: 'Arşivde' };
  let me = null;

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 4200);
  }
  async function api(url, { body, ...options } = {}) {
    const json = body && !(body instanceof FormData);
    const res = await fetch(url, {
      credentials: 'same-origin', ...options,
      ...(json ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { body })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw Object.assign(new Error(data.error || 'İşlem tamamlanamadı.'), { status: res.status });
    return data;
  }

  const member = () => ['student', 'alumni'].includes(me.userRole);
  const kind = () => (member() ? document.querySelector('input[name="kind"]:checked').value : me.userRole);

  function drawHead(photo) {
    $('heroAvatar').innerHTML = face(photo ? { ...me, avatarUrl: photo } : me);
    $('heroName').textContent = me.name || me.email;
    $('heroSub').textContent = workLine(me);
    $('heroRoleBadge').hidden = false;
    $('heroRoleBadge').textContent = roleLabel(me.userRole);
    $('heroActions').innerHTML = `<a href="/users/${encodeURIComponent(me.id)}" class="btn-ch-white">Rehberdeki hâlim</a>${me.userRole === 'admin' ? '<a href="/admin" class="btn-ch-yellow">Yönetim paneli</a>' : ''}`;
  }

  function applyKind() {
    const student = kind() === 'student';
    $('fYearLabel').textContent = student ? 'Beklenen mezuniyet yılı' : 'Mezuniyet yılı';
    $('openRow').style.display = student ? 'none' : '';
    $('visibilityNote').textContent = student
      ? 'Profilini yalnızca üyeler görür. Mezun olduğunda "Mezunum"u seçip kaydet.'
      : 'Adın, işin, bölümün, yılın, şehrin ve yetkinliklerin rehberde herkese görünür. E-postanı izin vermedikçe diğer üyeler görmez.';
  }

  function fillForm() {
    $('kindRow').style.display = member() ? '' : 'none';
    if (member()) document.querySelector(`input[name="kind"][value="${me.userRole}"]`).checked = true;
    $('fName').value = me.name || '';
    $('fEmail').value = me.email || '';
    closeEmailCode();
    $('fDepartment').value = tr(me.department);
    $('fYear').value = me.graduationYear || '';
    $('fCompany').value = me.company || '';
    $('fJobTitle').value = me.role || '';
    $('fCity').value = tr(me.city);
    $('fCountry').value = tr(me.country);
    $('fSkills').value = (me.skills || []).join(', ');
    $('fOpen').checked = Boolean(me.openToQuestions);
    applyKind();
  }

  let codeSentTo = null;
  function closeEmailCode() {
    codeSentTo = null;
    $('emailCodeRow').hidden = true;
    $('fEmailCode').value = '';
  }

  /** Yeni e-posta ancak o adrese gelen kodla kaydedilir. Kod gönderildiyse true döner, kullanıcı kodu yazıp yeniden kaydeder. */
  async function askEmailCode(email) {
    if (me.userRole === 'admin' || email === me.email || email === codeSentTo) return false;
    await api('/api/users/me/email-code', { method: 'POST', body: { email } });
    codeSentTo = email;
    $('emailCodeRow').hidden = false;
    $('fEmailCode').value = '';
    $('fEmailCode').focus();
    toast('Yeni adresine bir kod gönderdik. Kodu yazıp yeniden kaydet.');
    return true;
  }

  /** Dokunulmayan alanda kayıttaki değer kalır, ekrandaki Türkçe karşılığı veritabanına yazılmaz. */
  function keep(id, stored) {
    const value = $(id).value.trim();
    return value === tr(stored) ? stored : value;
  }

  async function save(e) {
    e.preventDefault();
    if (!me) return;
    const btn = $('saveProfileBtn');
    btn.disabled = true; btn.textContent = 'Kaydediliyor';
    const before = me.userRole;
    const email = $('fEmail').value.trim().toLowerCase();
    try {
      if (await askEmailCode(email)) return;
      me = (await api(`/api/users/${me.userId}`, {
        method: 'PATCH',
        body: {
          name: $('fName').value.trim(),
          email,
          ...(email === codeSentTo ? { emailCode: $('fEmailCode').value.trim() } : {}),
          department: keep('fDepartment', me.department),
          graduationYear: parseInt($('fYear').value, 10),
          company: $('fCompany').value.trim(),
          role: $('fJobTitle').value.trim(),
          city: keep('fCity', me.city),
          country: keep('fCountry', me.country),
          skills: $('fSkills').value.split(',').map((s) => s.trim()).filter(Boolean),
          ...(member() ? { userRole: kind() } : {}),
          openToQuestions: kind() !== 'student' && $('fOpen').checked
        }
      })).data;
      closeEmailCode();
      drawHead();
      toast(before === 'student' && me.userRole === 'alumni' ? 'Tebrikler! Artık mezun rehberindesin.' : 'Profilin kaydedildi.');
      loadJobs(); loadGuides();
      window.initAuthNavbarRefresh();
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false; btn.textContent = 'Değişiklikleri kaydet';
    }
  }

  const common = (a, b) => (a || []).filter((s) => (b || []).some((t) => foldText(s) === foldText(t)));
  const failed = (box, text) => { box.innerHTML = `<p class="error-text">${text}</p>`; };

  async function loadOverview() {
    try {
      const d = (await api('/api/admin/overview')).data;
      $('adminMetricsRow').innerHTML = [[d.users.alumni, 'mezun'], [d.users.students, 'öğrenci'], [d.jobs.active, 'açık ilan'], [d.applications.submitted, 'yeni başvuru'], [d.announcements.published, 'yayındaki duyuru']]
        .map(([n, text]) => `<span><b>${n}</b>${text}</span>`).join('');
      $('adminSpecialBox').style.display = 'block';
    } catch { /* özet gelmezse kutu hiç görünmez */ }
  }

  async function loadGuides() {
    const student = me.userRole === 'student';
    $('guideBox').style.display = student ? 'block' : 'none';
    if (!student) return;
    try {
      const people = (await api('/api/users?userRole=alumni')).data;
      const list = people.filter((u) => u.openToQuestions)
        .map((u) => ({ u, skills: common(u.skills, me.skills), dept: tr(u.department) === tr(me.department) }))
        .sort((a, b) => (b.skills.length * 2 + b.dept) - (a.skills.length * 2 + a.dept)).slice(0, 4);
      const why = ({ u, skills, dept }) => (skills.length ? `Ortak: ${skills.slice(0, 3).join(', ')}` : dept ? 'Aynı bölümden' : tr(u.department));
      $('guideList').innerHTML = list.length
        ? `<ul>${list.map((g) => `<li><a class="person" href="/users/${encodeURIComponent(g.u.id)}">${face(g.u)}<span><strong>${esc(g.u.name)}</strong><small>${esc(workLine(g.u))}</small><small>${esc(why(g))}</small></span></a>${g.u.email ? `<a class="btn-mini" href="mailto:${esc(g.u.email)}" aria-label="${esc(g.u.name)}: e-posta yaz">Yaz</a>` : ''}</li>`).join('')}</ul>`
        : '<p class="quiet">Henüz soru almayı kabul eden mezun yok. Rehberde sana yakın yollardan gidenlere bakabilirsin.</p>';
    } catch { failed($('guideList'), 'Mezunlar yüklenemedi.'); }
  }

  async function loadNews() {
    const box = $('myAnnouncementsList');
    $('staffSpecialBox').style.display = 'block';
    try {
      const items = (await api(`/api/users/${me.userId}/announcements`)).data || [];
      box.innerHTML = items.length ? items.slice(0, 5).map((a) => `<div class="list-item"><div><strong>${esc(a.title)}</strong><small>${NEWS[a.status] || ''}</small></div><div><a href="/announcements/${esc(a.id)}/edit" class="btn-mini">Düzenle</a></div></div>`).join('') : '<p class="quiet">Henüz duyuru yazmadın.</p>';
    } catch { failed(box, 'Duyurular yüklenemedi.'); }
  }

  async function loadApplications() {
    const box = $('myApplicationsList');
    try {
      const items = (await api(`/api/users/${me.userId}/applications`)).data || [];
      box.innerHTML = items.length ? items.map((a) => `<div class="list-item"><div><strong>${esc(a.jobTitle || 'İlan')}</strong><small>${esc([a.companyName, new Date(a.appliedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(', '))}</small></div><div><span class="state${a.status === 'accepted' ? ' good' : ''}">${STATUS[a.status] || ''}</span><button type="button" class="btn-mini danger" data-withdraw="${esc(a.id)}">Geri çek</button></div></div>`).join('')
        : '<p class="quiet">Henüz başvurun yok. Bir ilana başvurduğunda buradan takip edebilirsin.</p>';
    } catch { failed(box, 'Başvurular yüklenemedi.'); }
  }

  async function loadJobs() {
    const box = $('recommendedJobsList'); const student = me.userRole === 'student';
    $('jobsTitle').textContent = student ? 'Staj ve ilk iş ilanları' : 'Sana uyabilecek ilanlar';
    $('jobsNote').textContent = student ? 'Stajlar ve yeni başlayanlara açık işler önce gelir.' : 'Yetkinliklerinle en çok örtüşenler önce gelir.';
    try {
      const jobs = (await api('/api/jobs')).data.filter((j) => j.status === 'active');
      const ranked = jobs.map((j) => {
        const hits = common(j.skills, me.skills);
        const early = j.employmentType === 'Internship' ? 2 : j.experienceLevel === 'Entry-Level' ? 1 : 0;
        return { j, hits, early, score: hits.length * 2 + (student ? early * 4 : 0) };
      }).sort((a, b) => b.score - a.score).slice(0, 4);
      box.innerHTML = ranked.length ? ranked.map(({ j, hits, early }) => `<div class="list-item"><div><strong>${esc(j.title)}</strong><small>${esc([j.companyName, tr(j.location)].filter(Boolean).join(', '))}</small>${hits.length ? `<small>Ortak: ${esc(hits.slice(0, 4).join(', '))}</small>` : ''}</div><div>${student && early ? `<span class="state good">${early === 2 ? 'Staj' : 'Yeni başlayan'}</span>` : ''}<a href="/jobs/${esc(j.id)}" class="btn-mini">İlanı aç</a></div></div>`).join('') : '<p class="quiet">Şu an açık ilan yok.</p>';
    } catch { failed(box, 'İlanlar yüklenemedi.'); }
  }

  async function upload() {
    const file = $('mediaFileInput').files[0]; const type = $('mediaTypeSelect').value;
    const btn = $('uploadMediaBtn'); const out = $('mediaUploadResult');
    if (!file) { toast('Önce bir dosya seç.'); return; }
    btn.disabled = true; btn.textContent = 'Yükleniyor'; out.style.display = 'none';
    try {
      const body = new FormData();
      body.append('file', file); body.append('type', type);
      const json = await api('/api/integrations/media/upload', { method: 'POST', body });
      if (type === 'avatar') { me.avatarUrl = json.data.url; drawHead(`${json.data.url}${json.data.url.includes('?') ? '&' : '?'}t=${Date.now()}`); }
      out.style.display = 'block';
      out.innerHTML = `${esc(json.message)} <a href="${esc(json.data.url)}" target="_blank" rel="noopener" style="text-decoration: underline;">Dosyayı aç</a>`;
    } catch (err) { toast(err.message); } finally { btn.disabled = false; btn.textContent = 'Yükle'; }
  }

  async function syncGitHub() {
    const username = $('ghUsernameInput').value.trim(); const btn = $('ghSyncBtn'); const out = $('ghPreviewBox');
    if (!username) { toast('GitHub kullanıcı adını yaz.'); return; }
    const meta = $('ghSyncMeta').checked;
    btn.disabled = true; btn.textContent = 'Aktarılıyor';
    try {
      const json = await api('/api/integrations/github/sync', { method: 'POST', body: { username, syncAvatar: $('ghSyncAvatar').checked, syncCompany: meta, syncBio: meta, syncLocation: meta } });
      if (json.user) { me = json.user; drawHead(); fillForm(); }
      const found = json.github.extractedSkills || [];
      out.innerHTML = `<p><a href="${esc(json.github.profileUrl)}" target="_blank" rel="noopener" style="color: #0369A1; font-weight: 700; text-decoration: underline;">${esc(json.github.name || username)}</a> ${found.length ? `hesabından şu diller eklendi: ${esc(found.join(', '))}.` : 'hesabında eklenecek bir dil bulunamadı.'}</p>`;
      loadJobs();
    } catch (err) { failed(out, esc(err.message)); } finally { out.style.display = 'block'; btn.disabled = false; btn.textContent = 'Aktar'; }
  }

  $('selfProfileForm').addEventListener('submit', save);
  $('uploadMediaBtn').addEventListener('click', upload);
  $('ghSyncBtn').addEventListener('click', syncGitHub);
  document.querySelectorAll('input[name="kind"]').forEach((i) => i.addEventListener('change', () => {
    applyKind();
    // Mezun olan öğrencide ileri tarihli "beklenen" yıl bu yıla çekilir, istenirse elle düzeltilir.
    const now = new Date().getFullYear();
    if (kind() === 'alumni' && Number($('fYear').value) > now) $('fYear').value = now;
  }));
  $('myApplicationsList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-withdraw]');
    if (!b || !confirm('Bu başvuruyu geri çekmek istiyor musun?')) return;
    try { await api(`/api/applications/${b.dataset.withdraw}`, { method: 'DELETE' }); toast('Başvurun geri çekildi.'); loadApplications(); } catch (err) { toast(err.message); }
  });

  (async function start() {
    try { me = (await api('/api/users/me')).data; } catch (err) {
      if (err.status === 401) window.location.href = '/login?redirect=/profile'; else toast('Profilin şu an açılamıyor. Sayfayı yenile.');
      return;
    }
    $('welcomeBar').hidden = new URLSearchParams(window.location.search).get('yeni') !== '1';
    drawHead(); fillForm();
    if (me.userRole === 'admin') loadOverview();
    if (['admin', 'coordinator'].includes(me.userRole)) loadNews();
    loadApplications(); loadJobs(); loadGuides();
  })();
})();
