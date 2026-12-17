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
const { escapeHtml, escapeRecord } = require('../utils/html');
const { detailPage, facts, label, safeLink } = require('../utils/detailPage');
const JobPosting = require('../models/JobPosting');
const { canSeeJob } = require('../utils/privacy');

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
  async create(req, res) {
    try {
      res.status(200).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Post a Career Opening — Alumni Tracker</title>
          <link rel="stylesheet" href="/css/style.css">
        </head>
        <body style="background: #F8FAFC; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; padding: 40px 20px; color: #1E293B;">
          <div style="max-width: 680px; margin: 0 auto; background: #FFFFFF; border-radius: 20px; padding: 36px; box-shadow: 0 10px 30px rgba(10, 22, 40, 0.08); border: 1px solid #E2E8F0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
              <a href="/jobs" style="color: #0A1628; text-decoration: none; font-weight: 600; font-size: 0.95rem;">← Back to Career Board</a>
              <span style="background: #F1F5F9; color: #475569; padding: 4px 12px; border-radius: 12px; font-size: 0.8rem; font-weight: 600;">Istanbul University YBS</span>
            </div>

            <h1 style="color: #0A1628; font-size: 1.8rem; margin-bottom: 8px;">💼 Post a New Career Vacancy</h1>
            <p style="color: #64748B; font-size: 0.95rem; margin-bottom: 28px;">Connect talented graduates with opportunities at your organization.</p>

            <form action="/jobs" method="POST" style="display: flex; flex-direction: column; gap: 18px;">
              <div>
                <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Position Title *</label>
                <input type="text" name="title" placeholder="e.g. Senior Cloud Architect" required style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                <div>
                  <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Company / Entity *</label>
                  <input type="text" name="companyName" placeholder="e.g. Google" required style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
                </div>
                <div>
                  <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Location *</label>
                  <input type="text" name="location" placeholder="e.g. Istanbul, Turkey" required style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
                </div>
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px;">
                <div>
                  <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Employment Type</label>
                  <select name="employmentType" style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                    <option value="Freelance">Freelance</option>
                  </select>
                </div>
                <div>
                  <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Work Mode</label>
                  <select name="workMode" style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
                <div>
                  <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Experience Level</label>
                  <select name="experienceLevel" style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
                    <option value="Mid-Level">Mid-Level</option>
                    <option value="Entry-Level">Entry-Level</option>
                    <option value="Senior">Senior</option>
                    <option value="Lead">Lead</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>
              </div>

              <div>
                <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Salary Range (Optional)</label>
                <input type="text" name="salaryRange" placeholder="e.g. ₺90,000 - ₺120,000 / month" style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
              </div>

              <div>
                <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Job Description *</label>
                <textarea name="description" rows="4" placeholder="Detailed responsibilities, team structure, and projects..." required style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;"></textarea>
              </div>

              <div>
                <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Candidate Requirements</label>
                <textarea name="requirements" rows="3" placeholder="Degree, technical skills, and years of experience..." style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;"></textarea>
              </div>

              <div>
                <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Required Skills (Comma separated)</label>
                <input type="text" name="skills" placeholder="e.g. PostgreSQL, Node.js, Docker, AWS" style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                <div>
                  <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Application URL</label>
                  <input type="url" name="applicationUrl" placeholder="https://careers.google.com/..." style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
                </div>
                <div>
                  <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px;">Contact Email</label>
                  <input type="email" name="contactEmail" placeholder="recruiter@company.com" style="width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px;">
                </div>
              </div>

              <button type="submit" style="background: #0A1628; color: #FFFFFF; padding: 12px 24px; border: none; border-radius: 10px; font-weight: 600; font-size: 1rem; cursor: pointer; margin-top: 10px;">
                Publish Career Opening
              </button>
            </form>
          </div>
        </body>
        </html>
      `);
    } catch (err) {
      res.status(500).send(`Error loading form: ${escapeHtml(err.message)}`);
    }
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
      res.status(400).send(`Failed to store job posting: ${escapeHtml(err.message)}`);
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
        lead: [job.companyName, job.location].filter(Boolean).join(', '),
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
      res.status(500).send(`Error: ${escapeHtml(err.message)}`);
    }
  }

  /**
   * [GET /jobs/:id/edit]
   * [CRUD: EDIT FORM] Pre-filled form for an existing job posting.
   */
  async edit(req, res) {
    try {
      const job = escapeRecord(await JobPosting.findById(req.params.id));
      if (!job) {
        return res.status(404).send('Job posting not found');
      }

      const inputStyle = 'width: 100%; padding: 10px 14px; border: 1px solid #CBD5E1; border-radius: 8px; font-family: inherit;';
      const field = (label, name, value, attrs = '') => `
        <label style="font-weight: 600; font-size: 0.9rem;">${label}
          <input name="${name}" value="${value || ''}" ${attrs} style="${inputStyle} margin-top: 6px;">
        </label>`;
      const area = (label, name, value, attrs = '') => `
        <label style="font-weight: 600; font-size: 0.9rem;">${label}
          <textarea name="${name}" rows="4" ${attrs} style="${inputStyle} margin-top: 6px;">${value || ''}</textarea>
        </label>`;
      const select = (label, name, value, options) => `
        <label style="font-weight: 600; font-size: 0.9rem;">${label}
          <select name="${name}" style="${inputStyle} margin-top: 6px;">
            ${options.map(o => `<option value="${o}" ${o === value ? 'selected' : ''}>${o}</option>`).join('')}
          </select>
        </label>`;

      return res.status(200).send(`
        <!DOCTYPE html>
        <html lang="tr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>İlanı Düzenle — Alumni Tracker</title>
          <link rel="stylesheet" href="/css/style.css">
        </head>
        <body style="background: #F8FAFC; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; padding: 40px 20px; color: #1E293B;">
          <div style="max-width: 680px; margin: 0 auto; background: #FFFFFF; border-radius: 20px; padding: 36px; border: 1px solid #E2E8F0;">
            <a href="/jobs/${job.id}" style="color: #0A1628; text-decoration: none; font-weight: 600;">← İlana dön</a>
            <h1 style="color: #0A1628; font-size: 1.8rem; margin: 16px 0 24px;">İlanı Düzenle</h1>
            <form action="/jobs/${job.id}/update" method="POST" style="display: flex; flex-direction: column; gap: 18px;">
              ${field('Pozisyon *', 'title', job.title, 'required minlength="3" maxlength="120"')}
              ${field('Şirket *', 'companyName', job.companyName, 'required minlength="2"')}
              ${field('Konum *', 'location', job.location, 'required')}
              ${select('Çalışma Türü', 'employmentType', job.employmentType, ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'])}
              ${select('Çalışma Şekli', 'workMode', job.workMode, ['Hybrid', 'Remote', 'On-site'])}
              ${select('Deneyim', 'experienceLevel', job.experienceLevel, ['Entry-Level', 'Mid-Level', 'Senior', 'Lead', 'Executive', 'Internship'])}
              ${select('Durum', 'status', job.status, ['draft', 'active', 'closed', 'archived'])}
              ${field('Ücret Aralığı', 'salaryRange', job.salaryRange)}
              ${area('Açıklama *', 'description', job.description, 'required')}
              ${area('Aranan Nitelikler', 'requirements', job.requirements)}
              ${field('Yetkinlikler (virgülle)', 'skills', (job.skills || []).join(', '))}
              <button type="submit" style="background: #0A1628; color: #FFFFFF; padding: 12px 24px; border: none; border-radius: 10px; font-weight: 600; cursor: pointer;">Kaydet</button>
            </form>
          </div>
        </body>
        </html>
      `);
    } catch (err) {
      return res.status(500).send(`Error loading form: ${escapeHtml(err.message)}`);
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
        return res.status(404).send('Job posting not found');
      }
      return res.redirect(303, `/jobs/${updated.id}`);
    } catch (err) {
      return res.status(err.statusCode || 400).send(`Failed to update job posting: ${escapeHtml(err.message)}`);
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
        return res.status(404).send('Job posting not found');
      }
      await JobPosting.delete(req.params.id);
      return res.redirect(303, '/jobs');
    } catch (err) {
      return res.status(err.statusCode || 400).send(`Failed to delete job posting: ${escapeHtml(err.message)}`);
    }
  }
}

module.exports = new JobController();
