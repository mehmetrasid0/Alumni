/**
 * ============================================================================
 * Alumni Tracker — Web User Controller (UserController)
 * ============================================================================
 * Architectural Layer: CONTROLLER (Web View & Request Lifecycle)
 * 
 * Description:
 *   Handles full browser-facing MVC CRUD operations and HTML view delivery
 *   for the Alumni Users resource:
 *   1. index()   - [GET /users]        List all alumni (Directory View)
 *   2. create()  - [GET /users/create] Render new alumnus registration form view
 *   3. store()   - [POST /users]       Process registration and redirect to /users
 *   4. show()    - [GET /users/:id]    Render single alumnus profile view
 *   5. edit()    - [GET /users/:id/edit] Render pre-filled edit form view
 *   6. update()  - [POST /users/:id/update] Process updates and redirect to /users/:id
 *   7. destroy() - [POST /users/:id/delete] Process deletion and redirect to /users
 *   Plus static portal pages: home() and about()
 * ============================================================================
 */

const path = require('path');
const { escapeHtml, escapeRecord } = require('../utils/html');
const User = require('../models/User');
const { canSeeUser, publicUser } = require('../utils/privacy');
const { emailConfirmer } = require('../utils/emailChange');
const { detailPage, formPage, facts, label, safeLink } = require('../utils/detailPage');

const BACK_TO_DIRECTORY = { href: '/users', text: 'Mezun rehberine dön' };

const notFoundPage = () => detailPage({
  title: 'Kişi bulunamadı', heading: 'Bu kişi rehberde yok', back: BACK_TO_DIRECTORY,
  body: '<section><p>Kayıt silinmiş ya da bağlantı yanlış olabilir. Rehberde adıyla arayabilirsin.</p></section>'
});

/** Kişi ekleme ve düzenleme formu. */
const personForm = ({ withRole = false, ...page }) => formPage({
  ...page,
  fields: [
    ['name', 'Ad soyad', { attrs: 'required maxlength="150"' }],
    ['email', 'E-posta', { type: 'email', attrs: 'required maxlength="255"' }],
    ...(withRole ? [['userRole', 'Hesap türü', { options: [['alumni', 'Mezun'], ['student', 'Öğrenci']] }]] : []),
    ['department', 'Bölüm', { attrs: 'maxlength="100" placeholder="Yönetim Bilişim Sistemleri"' }],
    ['graduationYear', 'Mezuniyet yılı (öğrencide beklenen yıl)', { type: 'number', attrs: 'min="1950" max="2100"' }],
    ['company', 'Şirket', { attrs: 'maxlength="150"' }],
    ['role', 'Görev', { attrs: 'maxlength="100"' }]
  ]
});

class UserController {
  /**
   * [GET /]
   * Portal landing page view.
   */
  home(req, res) {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
  }

  /**
   * [GET /about]
   * Institutional about page view.
   */
  about(req, res) {
    res.sendFile(path.join(__dirname, '..', 'public', 'about.html'));
  }

  /**
   * [GET /users] or [GET /alumni]
   * [CRUD: READ ALL] Renders the Alumni Directory listing view.
   */
  index(req, res) {
    res.sendFile(path.join(__dirname, '..', 'public', 'alumni.html'));
  }

  /**
   * [GET /users/create] or [GET /users/new]
   * [CRUD: CREATE FORM] Renders the HTML form view to register a new alumnus.
   */
  create(req, res) {
    return res.status(200).send(personForm({ title: 'Kişi ekle', action: '/users', back: BACK_TO_DIRECTORY, submit: 'Kişiyi ekle', withRole: true }));
  }

  /**
   * [POST /users]
   * [CRUD: STORE / CREATE] Processes web form submission and redirects to /users.
   */
  async store(req, res) {
    try {
      const newUser = await User.create(req.body);
      if (typeof req.accepts === 'function' && req.accepts('html')) {
        return res.redirect('/users');
      }
      return res.redirect ? res.redirect('/users') : res.status(201).json({ success: true, data: newUser });
    } catch (err) {
      return res.status(err.statusCode || 400).send(personForm({ title: 'Kişi ekle', action: '/users', back: BACK_TO_DIRECTORY, submit: 'Kişiyi ekle', withRole: true, values: req.body, error: err.message }));
    }
  }

  /**
   * [GET /users/:id]
   * [CRUD: READ ONE] Renders detailed profile view with Edit and Delete action controls.
   */
  async show(req, res) {
    try {
      const record = await User.findById(req.params.id);
      if (record && !canSeeUser(record, req.authUser)) {
        return res.status(403).send(detailPage({
          title: 'Üyelere açık profil', heading: 'Öğrenci profilleri yalnızca üyelere açık', back: BACK_TO_DIRECTORY,
          body: `<section><p>Bu kişiyi görmek için hesabınla giriş yap.</p><div class="detail-actions"><a class="btn-ch-yellow" href="/login?redirect=${encodeURIComponent(`/users/${record.id}`)}">Giriş yap</a><a class="btn-ch-white" href="/register">Hesap aç</a></div></section>`
        }));
      }
      const user = escapeRecord(publicUser(record, req.authUser));
      if (!user) return res.status(404).send(notFoundPage());

      const isStudent = record.userRole === 'student';
      const actor = req.authUser || null;
      const isSelf = Boolean(actor && String(actor.id) === String(user.userId));
      const isAdmin = Boolean(actor && String(actor.userRole).toLowerCase() === 'admin');
      const media = safeLink(user.avatarUrl) || String(user.avatarUrl || '').startsWith('/')
        ? `<img class="detail-face" src="${user.avatarUrl}" alt="">`
        : `<div class="detail-face" data-face="${user.name}" aria-hidden="true"></div>`;
      const email = user.email
        ? `<a href="mailto:${user.email}">${user.email}</a>`
        : actor
          ? 'Bu mezun şimdilik soru almıyor'
          : `<a href="/login?redirect=/users/${user.id}">Görmek için giriş yap</a>`;
      const actions = [
        isSelf ? '<a class="btn-ch-yellow" href="/profile">Profilime git</a>' : '',
        isSelf || isAdmin ? `<a class="btn-ch-white" href="/users/${user.id}/edit">Bilgileri düzenle</a>` : '',
        isAdmin ? `<form action="/users/${user.id}/delete" method="POST" onsubmit="return confirm('Bu kayıt silinsin mi? Geri alınamaz.');"><button class="btn-danger" type="submit">Kaydı sil</button></form>` : ''
      ].join('');

      return res.status(200).send(detailPage({
        title: user.name,
        heading: user.name,
        lead: [user.role, user.company].filter(Boolean).join(', ') || (isStudent ? 'YBS öğrencisi' : 'Mezun'),
        media,
        back: BACK_TO_DIRECTORY,
        body: `
          <div>
            ${user.skills && user.skills.length ? `<section><h2>Yetkinlikler</h2><ul class="detail-tags">${user.skills.map((skill) => `<li>${skill}</li>`).join('')}</ul></section>` : ''}
            ${record.openToQuestions && actor ? `<section><h2>Sorulara açık</h2><p>${user.name} öğrencilerin ve mezunların kendisine yazabileceğini belirtti.</p>${user.email && !isSelf ? `<div class="detail-actions"><a class="btn-ch-yellow" href="mailto:${user.email}">E-posta yaz</a></div>` : ''}</section>` : ''}
            <section><h2>${isStudent ? 'Yolun devamı' : 'Aynı yoldan gidenler'}</h2><p>${user.company ? `<a href="/users?q=${encodeURIComponent(record.company)}">${user.company} çalışanı mezunlara</a> bak.` : '<a href="/users">Mezun rehberine</a> bak.'}</p></section>
          </div>
          <aside>
            <dl class="detail-facts">${facts([
              ['Bölüm', label(user.department)], [isStudent ? 'Beklenen mezuniyet' : 'Mezuniyet yılı', user.graduationYear], ['Şehir', [label(user.city), label(user.country)].filter(Boolean).join(', ')], ['E-posta', email]
            ])}</dl>
            ${actions ? `<div class="detail-actions">${actions}</div>` : ''}
          </aside>`
      }));
    } catch (err) {
      return res.status(500).send('Profil şu an açılamıyor.');
    }
  }

  /**
   * [GET /users/:id/edit]
   * [CRUD: EDIT FORM] Renders the pre-filled HTML form view to modify an existing alumnus.
   */
  async edit(req, res) {
    try {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).send(notFoundPage());
      return res.status(200).send(personForm({
        title: 'Bilgileri düzenle', action: `/users/${user.id}/update`, back: { href: `/users/${user.id}`, text: 'Profile dön' }, submit: 'Değişiklikleri kaydet', values: user
      }));
    } catch (err) {
      return res.status(500).send('Form şu an açılamıyor.');
    }
  }

  /**
   * [POST /users/:id/update]
   * [CRUD: UPDATE] Processes form updates and redirects to /users/:id.
   */
  async update(req, res) {
    try {
      const updatedUser = await User.update(req.params.id, req.body, true, { confirmEmail: emailConfirmer(req) });
      if (typeof req.accepts === 'function' && req.accepts('html')) {
        return res.redirect(`/users/${updatedUser.id}`);
      }
      return res.redirect ? res.redirect(`/users/${updatedUser.id}`) : res.status(200).json({ success: true, data: updatedUser });
    } catch (err) {
      return res.status(err.statusCode || 400).send(personForm({
        title: 'Bilgileri düzenle', action: `/users/${encodeURIComponent(req.params.id)}/update`, back: { href: `/users/${encodeURIComponent(req.params.id)}`, text: 'Profile dön' }, submit: 'Değişiklikleri kaydet', values: req.body, error: err.message
      }));
    }
  }

  /**
   * [POST /users/:id/delete] or [GET /users/:id/delete]
   * [CRUD: DESTROY / DELETE] Deletes the user record and redirects to /users.
   */
  async destroy(req, res) {
    try {
      await User.delete(req.params.id);
      if (typeof req.accepts === 'function' && req.accepts('html')) {
        return res.redirect('/users');
      }
      return res.redirect ? res.redirect('/users') : res.status(200).json({ success: true, message: 'Deleted' });
    } catch (err) {
      return res.status(err.statusCode || 404).send(detailPage({
        title: 'Kayıt silinemedi', heading: 'Kayıt silinemedi', back: BACK_TO_DIRECTORY, body: `<section><p>${escapeHtml(err.message)}</p></section>`
      }));
    }
  }
}

// Export singleton instance
module.exports = new UserController();
