/**
 * ============================================================================
 * Alumni Tracker — Web Announcement Controller (AnnouncementController)
 * ============================================================================
 * Architectural Layer: CONTROLLER (Web View & Request Lifecycle)
 * Author: Mehmet Raşid Ünlüel
 * Institution: Istanbul University (Management Information Systems / YBS, 3rd Year)
 * 
 * Description:
 *   Handles full browser-facing MVC CRUD operations and HTML view delivery
 *   for the Announcements resource without an external database connection:
 *   1. index()   - [GET /announcements]         Renders Announcement Management Interface
 *   2. create()  - [GET /announcements/create]  Renders new announcement authoring form view
 *   3. store()   - [POST /announcements]        Processes creation and redirects to /announcements
 *   4. show()    - [GET /announcements/:id]     Renders single announcement detail view
 *   5. edit()    - [GET /announcements/:id/edit] Renders pre-filled edit form view
 *   6. update()  - [POST /announcements/:id/update] Processes updates and redirects to /announcements/:id
 *   7. destroy() - [POST /announcements/:id/delete] Processes deletion and redirects to /announcements
 * ============================================================================
 */

const path = require('path');
const { escapeRecord } = require('../utils/html');
const Announcement = require('../models/Announcement');
const { canSeeAnnouncement } = require('../utils/privacy');
const { detailPage, formPage, notePage, facts } = require('../utils/detailPage');

const CATEGORY_LABELS = { General: 'Genel', Event: 'Etkinlik', Career: 'Kariyer', Academic: 'Akademik', Networking: 'Tanışma' };

const BACK_TO_LIST = { href: '/announcements', text: 'Duyurulara dön' };

const announcementForm = (page) => formPage({
  ...page,
  fields: [
    ['title', 'Başlık', { attrs: 'required minlength="3" maxlength="200" placeholder="YBS mezunlar buluşması"' }],
    ['content', 'Duyuru', { type: 'area', attrs: 'required minlength="10"' }],
    ['category', 'Konu', { options: Object.entries(CATEGORY_LABELS) }],
    ['priority', 'Öncelik', { options: [['low', 'Düşük'], ['medium', 'Normal'], ['high', 'Yüksek'], ['urgent', 'Acil']] }],
    ['status', 'Durum', { options: [['published', 'Yayında'], ['draft', 'Taslak'], ['archived', 'Arşiv']] }],
    ['targetAudience', 'Kimler için', { attrs: 'maxlength="150" placeholder="Bütün mezunlar"' }],
    ['pinned', 'Listenin başına sabitle', { type: 'check' }]
  ]
});

class AnnouncementController {
  /**
   * [GET /announcements]
   * [CRUD: READ ALL] Renders the Announcement Management Interface.
   */
  index(req, res) {
    res.sendFile(path.join(__dirname, '..', 'public', 'announcements.html'));
  }

  /**
   * [GET /announcements/create]
   * [CRUD: CREATE FORM] Renders the HTML form view to author a new announcement.
   */
  create(req, res) {
    return res.status(200).send(announcementForm({
      title: 'Duyuru yaz', action: '/announcements', back: BACK_TO_LIST, submit: 'Duyuruyu kaydet', values: { priority: 'medium', status: 'published' }
    }));
  }

  /**
   * [POST /announcements]
   * [CRUD: STORE] Process form submission, persist via Announcement Model, and redirect.
   */
  async store(req, res) {
    try {
      await Announcement.create({ ...req.body, authorId: req.authUser.id });
      return res.redirect(302, '/announcements');
    } catch (err) {
      return res.status(err.statusCode || 400).send(announcementForm({
        title: 'Duyuru yaz', action: '/announcements', back: BACK_TO_LIST, submit: 'Duyuruyu kaydet', values: req.body, error: err.message
      }));
    }
  }

  /**
   * [GET /announcements/:id]
   * [CRUD: READ ONE / SHOW] Detail view for an announcement.
   */
  async show(req, res) {
    const item = escapeRecord(await Announcement.findById(req.params.id));
    const back = BACK_TO_LIST;

    if (!canSeeAnnouncement(item, req.authUser)) {
      return res.status(404).send(detailPage({
        title: 'Duyuru bulunamadı', heading: 'Bu duyuru yayında değil', back,
        body: '<section><p>Duyuru kaldırılmış ya da bağlantı yanlış olabilir.</p></section>'
      }));
    }

    const actor = req.authUser;
    const canModify = Boolean(actor && (actor.userRole === 'admin' ||
      (actor.userRole === 'coordinator' && String(item.authorId) === String(actor.id))));

    return res.status(200).send(detailPage({
      title: item.title,
      heading: item.title,
      back,
      body: `
        <div><section><p>${item.content}</p></section></div>
        <aside>
          <dl class="detail-facts">${facts([
            ['Kategori', CATEGORY_LABELS[item.category] || item.category],
            ['Yazan', item.author],
            ['Tarih', new Date(item.createdAt).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Europe/Istanbul' })],
            ['Durum', item.status === 'published' ? '' : (item.status === 'draft' ? 'Taslak' : 'Arşiv')]
          ])}</dl>
          ${canModify ? `<div class="detail-actions">
            <a class="btn-ch-white" href="/announcements/${item.id}/edit">Düzenle</a>
            <form action="/announcements/${item.id}/delete" method="POST" onsubmit="return confirm('Duyuru silinsin mi? Geri alınamaz.');"><button class="btn-danger" type="submit">Sil</button></form>
          </div>` : ''}
        </aside>`
    }));
  }

  /**
   * [GET /announcements/:id/edit]
   * [CRUD: EDIT FORM] Form view to update an existing announcement.
   */
  async edit(req, res) {
    const item = await Announcement.findById(req.params.id);
    if (!item) return res.status(404).send(notePage('Duyuru bulunamadı', 'Duyuru kaldırılmış ya da bağlantı yanlış olabilir.', BACK_TO_LIST));

    return res.status(200).send(announcementForm({
      title: 'Duyuruyu düzenle', action: `/announcements/${item.id}/update`, back: { href: `/announcements/${item.id}`, text: 'Duyuruya dön' }, submit: 'Değişiklikleri kaydet', values: item
    }));
  }

  /**
   * [POST /announcements/:id/update]
   * [CRUD: UPDATE] Process form updates and redirect to announcement view.
   */
  async update(req, res) {
    try {
      // İşaretsiz kutu formda hiç gönderilmez, bu yüzden "sabitleme" burada açıkça kapatılır.
      await Announcement.update(req.params.id, { ...req.body, pinned: Boolean(req.body.pinned) }, false);
      return res.redirect(302, `/announcements/${req.params.id}`);
    } catch (err) {
      const id = encodeURIComponent(req.params.id);
      return res.status(err.statusCode || 400).send(announcementForm({
        title: 'Duyuruyu düzenle', action: `/announcements/${id}/update`, back: { href: `/announcements/${id}`, text: 'Duyuruya dön' }, submit: 'Değişiklikleri kaydet', values: req.body, error: err.message
      }));
    }
  }

  /**
   * [POST /announcements/:id/delete]
   * [CRUD: DESTROY] Delete announcement and redirect to management interface.
   */
  async destroy(req, res) {
    try {
      await Announcement.delete(req.params.id);
      return res.redirect(302, '/announcements');
    } catch (err) {
      return res.status(err.statusCode || 404).send(notePage('Duyuru silinemedi', err.message, BACK_TO_LIST));
    }
  }
}

// Export singleton instance
module.exports = new AnnouncementController();

