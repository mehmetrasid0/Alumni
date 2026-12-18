/**
 * ============================================================================
 * Alumni Tracker — Web Job Controller (JobController)
 * ============================================================================
 * Architectural Layer: CONTROLLER (Web View & Request Lifecycle)
 * Author: Mehmet Raşid Ünlüel (Istanbul University - YBS)
 * Specification Reference: DDD.md
 * Supports Direct Career Web Views:
 *   1. index()    - [GET /jobs]               Directory of all career openings
 *   2. create()   - [GET /jobs/create]        Form to publish new job vacancy
 *   3. store()    - [POST /jobs]              Process job publication
 *   4. show()     - [GET /jobs/:id]           Single job detail presentation
 *   5. edit()     - [GET /jobs/:id/edit]      Form to edit existing job posting
 *   6. update()   - [POST /jobs/:id/update]   Process job modifications
 *   7. destroy()  - [POST /jobs/:id/delete]   Delete job posting
 * ============================================================================
 */

const path = require('path');
const { escapeRecord } = require('../utils/html');
const { detailPage, formPage, notePage, choices, facts, label, safeLink } = require('../utils/detailPage');
const JobPosting = require('../models/JobPosting');
const { canSeeJob } = require('../utils/privacy');

const BACK_TO_JOBS = { href: '/jobs', text: 'İlanlara dön' };
const jobMissing = (res) => res.status(404).send(notePage('İlan bulunamadı', 'İlan kaldırılmış ya da bağlantı yanlış olabilir.', BACK_TO_JOBS));

const jobForm = ({ withStatus = false, ...page }) => formPage({
  ...page,
  fields: [
    ['title', 'Pozisyon', { attrs: 'required minlength="3" maxlength="120"' }],
    ['companyName', 'Şirket', { attrs: 'required minlength="2" maxlength="150"' }],
    ['location', 'Konum', { attrs: 'required placeholder="İstanbul, Türkiye"' }],
    ['employmentType', 'Çalışma türü', { options: choices(['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance']) }],
    ['workMode', 'Çalışma yeri', { options: choices(['Hybrid', 'Remote', 'On-site']) }],
    ['experienceLevel', 'Deneyim', { options: choices(['Entry-Level', 'Mid-Level', 'Senior', 'Lead', 'Executive', 'Internship']) }],
    ...(withStatus ? [['status', 'Durum', { options: [['active', 'Açık'], ['draft', 'Taslak'], ['closed', 'Kapalı'], ['archived', 'Arşiv']] }]] : []),
    ['description', 'İş tanımı', { type: 'area', attrs: 'required' }],
    ['requirements', 'Aranan özellikler', { type: 'area' }],
    ['skills', 'Yetkinlikler', { hint: 'Virgülle ayır: SQL, Python, Power BI' }],
    ['salaryRange', 'Ücret (isteğe bağlı)', { attrs: 'maxlength="100"' }],
    ['applicationUrl', 'Şirketin başvuru sayfası (isteğe bağlı)', { type: 'url', attrs: 'placeholder="https://"' }],
    ['contactEmail', 'İletişim e-postası (isteğe bağlı)', { type: 'email' }]
  ]
});

class JobController {
  /**
   * [GET /jobs]
   * [CRUD: READ ALL] Renders the Career Board view.
   */
  index(req, res) {
    res.sendFile(path.join(__dirname, '..', 'public', 'jobs.html'));
  }

  /**
   * [GET /jobs/create]
   * [CRUD: CREATE FORM] Renders form to author a job posting.
   */
  create(req, res) {
    return res.status(200).send(jobForm({ title: 'İlan ekle', action: '/jobs', back: BACK_TO_JOBS, submit: 'İlanı yayınla', values: { experienceLevel: 'Entry-Level' } }));
  }

  /**
   * [POST /jobs]
   * [CRUD: STORE] Process form submission.
   */
  async store(req, res) {
    try {
      const payload = { ...req.body };
      if (typeof payload.skills === 'string') {
        payload.skills = payload.skills.split(',').map(s => s.trim()).filter(Boolean);
      }
      await JobPosting.create(payload);
      res.redirect('/jobs');
    } catch (err) {
      res.status(400).send(jobForm({ title: 'İlan ekle', action: '/jobs', back: BACK_TO_JOBS, submit: 'İlanı yayınla', values: req.body, error: err.message }));
    }
  }

  /**
   * [GET /jobs/:id]
   * [CRUD: SHOW] Display details of a single job.
   */
  async show(req, res) {
    try {
      const job = escapeRecord(await JobPosting.findById(req.params.id));
      if (!canSeeJob(job, req.authUser)) {
        return res.status(404).send(detailPage({
          title: 'İlan bulunamadı', heading: 'Bu ilan artık yok', back: { href: '/jobs', text: 'İlanlara dön' },
          body: '<section><p>İlan kaldırılmış ya da bağlantı yanlış olabilir.</p></section>'
        }));
      }

      JobPosting.incrementViews(job.id).catch(() => {});

      const deadline = job.deadline ? String(job.deadline).split('-').reverse().join('.') : 'Belirtilmemiş';
      const portal = safeLink(job.applicationUrl);
      return res.status(200).send(detailPage({
        title: job.title,
        heading: job.title,
        lead: [job.companyName, String(job.location || '').split(', ').map(label).join(', ')].filter(Boolean).join(', '),
        back: { href: '/jobs', text: 'İlanlara dön' },
        body: `
          <div>
            ${job.description ? `<section><h2>İş tanımı</h2><p>${job.description}</p></section>` : ''}
            ${job.requirements ? `<section><h2>Aranan özellikler</h2><p>${job.requirements}</p></section>` : ''}
            ${(job.skills || []).length ? `<section><h2>Yetkinlikler</h2><ul class="detail-tags">${job.skills.map((skill) => `<li>${skill}</li>`).join('')}</ul></section>` : ''}
          </div>
          <aside>
            <dl class="detail-facts">${facts([
              ['Çalışma yeri', label(job.workMode)], ['Çalışma türü', label(job.employmentType)], ['Deneyim', label(job.experienceLevel)],
              ['Ücret', job.salaryRange], ['Süreç', job.processDuration], ['Son başvuru', deadline]
            ])}</dl>
            <div class="detail-actions">
              ${job.status === 'active' ? `<a class="btn-ch-yellow" href="/jobs/${job.id}/apply">Başvur</a>` : '<p><b>Bu ilana başvurular kapandı.</b></p>'}
              ${portal ? `<a class="btn-ch-white" href="${portal}" target="_blank" rel="noopener">Şirketin sayfasını aç</a>` : ''}
              ${job.contactEmail ? `<a class="btn-ch-white" href="mailto:${job.contactEmail}">E-posta yaz</a>` : ''}
            </div>
          </aside>`
      }));
    } catch (err) {
      res.status(500).send(notePage('İlan açılamadı', 'Biraz sonra tekrar dene.', BACK_TO_JOBS));
    }
  }

  /**
   * [GET /jobs/:id/edit]
   * [CRUD: EDIT FORM] Pre-filled form for an existing job posting.
   */
  async edit(req, res) {
    try {
      const job = await JobPosting.findById(req.params.id);
      if (!job) return jobMissing(res);
      return res.status(200).send(jobForm({
        title: 'İlanı düzenle', action: `/jobs/${job.id}/update`, back: { href: `/jobs/${job.id}`, text: 'İlana dön' }, submit: 'Değişiklikleri kaydet', values: job, withStatus: true
      }));
    } catch (err) {
      return res.status(500).send(notePage('Form açılamadı', 'Biraz sonra tekrar dene.', BACK_TO_JOBS));
    }
  }

  /**
   * [POST /jobs/:id/update] [PUT /jobs/:id]
   * [CRUD: UPDATE] Persist the edit form.
   */
  async update(req, res) {
    try {
      const payload = { ...req.body };
      if (typeof payload.skills === 'string') {
        payload.skills = payload.skills.split(',').map(s => s.trim()).filter(Boolean);
      }
      const updated = await JobPosting.update(req.params.id, payload, true);
      if (!updated) {
        return jobMissing(res);
      }
      return res.redirect(303, `/jobs/${updated.id}`);
    } catch (err) {
      const id = encodeURIComponent(req.params.id);
      return res.status(err.statusCode || 400).send(jobForm({
        title: 'İlanı düzenle', action: `/jobs/${id}/update`, back: { href: `/jobs/${id}`, text: 'İlana dön' }, submit: 'Değişiklikleri kaydet', values: req.body, withStatus: true, error: err.message
      }));
    }
  }

  /**
   * [POST /jobs/:id/delete] [DELETE /jobs/:id]
   * [CRUD: DELETE] Remove a job posting.
   */
  async destroy(req, res) {
    try {
      const job = await JobPosting.findById(req.params.id);
      if (!job) {
        return jobMissing(res);
      }
      await JobPosting.delete(req.params.id);
      return res.redirect(303, '/jobs');
    } catch (err) {
      return res.status(err.statusCode || 400).send(notePage('İlan silinemedi', err.message, BACK_TO_JOBS));
    }
  }
}

module.exports = new JobController();
