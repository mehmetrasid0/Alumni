/**
 * ============================================================================
 * Alumni Tracker — Web Application Controller (ApplicationController)
 * ============================================================================
 * Architectural Layer: CONTROLLER (Web Presentation & Request Lifecycle)
 * Author: Mehmet Raşid Ünlüel (Istanbul University - YBS)
 * Specification Reference: DDD.md (Section 10)
 * ============================================================================
 */

const path = require('path');
const { escapeHtml, escapeRecord } = require('../utils/html');
const Application = require('../models/Application');
const { isStaff, canSeeJob } = require('../utils/privacy');
const { detailPage, facts, safeLink } = require('../utils/detailPage');
const { normalizeResumeUrl } = require('../middleware/privateUploads');
const JobPosting = require('../models/JobPosting');
const User = require('../models/User');

const STATUS_LABELS = {
  submitted: 'Gönderildi', under_review: 'İncelemede', shortlisted: 'Ön elemeyi geçti',
  interview_scheduled: 'Mülakat', accepted: 'Kabul', rejected: 'Olumsuz', withdrawn: 'Geri çekildi'
};

class ApplicationController {
  /**
   * [GET /applications] or [GET /jobs/:jobId/applications]
   * [CRUD: READ ALL] Renders the Applications Management Dashboard.
   */
  index(req, res) {
    res.sendFile(path.join(__dirname, '..', 'public', 'applications.html'));
  }

  /**
   * [GET /applications/:id]
   * [CRUD: READ ONE] Review a single candidate application.
   */
  async show(req, res) {
    try {
      const application = escapeRecord(await Application.findById(req.params.id));
      const back = { href: '/applications', text: 'Başvurulara dön' };
      if (!application) {
        return res.status(404).send(detailPage({
          title: 'Başvuru bulunamadı', heading: 'Bu başvuru yok', back, body: '<section><p>Başvuru geri çekilmiş olabilir.</p></section>'
        }));
      }

      const staff = isStaff(req.authUser);
      const cv = String(application.resumeUrl || '').startsWith('/uploads/resumes/') ? application.resumeUrl : safeLink(application.resumeUrl);
      return res.status(200).send(detailPage({
        title: `${application.applicantName}, ${application.jobTitle}`,
        heading: staff ? application.applicantName : application.jobTitle,
        lead: [staff ? application.jobTitle : '', application.companyName].filter(Boolean).join(', '),
        back,
        body: `
          <div>
            <section><h2>Ön yazı</h2><p>${application.coverLetter || 'Ön yazı eklenmemiş.'}</p></section>
            ${application.notes && staff ? `<section><h2>Değerlendirme notu</h2><p>${application.notes}</p></section>` : ''}
          </div>
          <aside>
            <dl class="detail-facts">${facts([
              ['Durum', STATUS_LABELS[application.status] || application.status],
              ['Başvuru tarihi', new Date(application.appliedAt).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul' })],
              ['E-posta', application.applicantEmail],
              ['Bölüm', application.applicantDepartment],
              ['Mezuniyet yılı', application.applicantGraduationYear]
            ])}</dl>
            <div class="detail-actions">
              ${cv ? `<a class="btn-ch-yellow" href="${cv}" target="_blank" rel="noopener">CV'yi aç</a>` : ''}
              <a class="btn-ch-white" href="/jobs/${application.jobId}">İlanı gör</a>
            </div>
          </aside>`
      }));
    } catch (err) {
      res.status(500).send(`Error: ${escapeHtml(err.message)}`);
    }
  }

  /**
   * [GET /jobs/:jobId/apply]
   * [NESTED WEB VIEW] Form to submit application for specific job.
   */
  async create(req, res) {
    try {
      const job = escapeRecord(await JobPosting.findById(req.params.jobId));
      if (!canSeeJob(job, req.authUser) || job.status !== 'active') {
        return res.status(404).send(detailPage({
          title: 'İlan kapalı', heading: 'Bu ilan başvuruya açık değil', back: { href: '/jobs', text: 'İlanlara dön' },
          body: '<section><p>İlan kapanmış ya da kaldırılmış olabilir.</p></section>'
        }));
      }

      return res.status(200).send(detailPage({
        title: `Başvuru: ${job.title}`,
        heading: job.title,
        lead: [job.companyName, job.location].filter(Boolean).join(', '),
        back: { href: `/jobs/${job.id}`, text: 'İlana dön' },
        body: `
          <form id="applyPage" class="detail-form" action="/jobs/${job.id}/apply" method="POST">
            <label for="cvFile">CV (PDF, en fazla 5 MB)</label>
            <input type="file" id="cvFile" accept="application/pdf">
            <label for="cvUrl">ya da CV bağlantısı</label>
            <input type="url" id="cvUrl" name="resumeUrl" placeholder="https://...">
            <label for="letter">Ön yazı</label>
            <textarea id="letter" name="coverLetter" rows="7" required placeholder="Deneyimini, projelerini ve bu işi neden istediğini anlat."></textarea>
            <p id="applyError" role="alert" hidden></p>
            <button class="btn-ch-yellow" type="submit">Başvuruyu gönder</button>
          </form>
          <script src="/js/cv-upload.js"></script>
          <script>
            document.getElementById('applyPage').addEventListener('submit', async function (event) {
              event.preventDefault();
              var form = event.target, error = document.getElementById('applyError'), button = form.querySelector('button');
              error.hidden = true; button.disabled = true;
              try {
                var resumeUrl = await resolveResumeUrl(document.getElementById('cvFile'), document.getElementById('cvUrl'));
                var res = await fetch('/api' + form.getAttribute('action'), {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ resumeUrl: resumeUrl, coverLetter: document.getElementById('letter').value })
                });
                var json = await res.json();
                if (!res.ok) throw new Error(json.message || json.error || 'Başvuru gönderilemedi.');
                location.href = '/applications';
              } catch (err) {
                error.textContent = err.message; error.hidden = false; button.disabled = false;
              }
            });
          </script>`
      }));
    } catch (err) {
      res.status(500).send(`Error: ${escapeHtml(err.message)}`);
    }
  }

  /**
   * [POST /jobs/:jobId/apply]
   * [NESTED WEB ACTION] Process candidate application submission.
   */
  async store(req, res) {
    try {
      const jobId = req.params.jobId;
      // Applicants always apply as themselves
      const applicantId = req.authUser.id;
      const job = await JobPosting.findById(jobId);
      if (!job) {
        return res.status(404).send('Bu ilan yok.');
      }
      if (job.status !== 'active') {
        return res.status(400).send('Bu ilan başvuruya açık değil.');
      }

      await Application.create({
        jobId,
        applicantId,
        resumeUrl: normalizeResumeUrl(req.body.resumeUrl, applicantId),
        coverLetter: req.body.coverLetter
      });

      res.redirect(`/applications`);
    } catch (err) {
      res.status(400).send(`Başvuru gönderilemedi: ${escapeHtml(err.message)}`);
    }
  }

  /**
   * [GET /users/:userId/applications]
   * [NESTED WEB VIEW] List applications submitted by specific alumnus.
   */
  async userApplications(req, res) {
    req.query.applicantId = req.params.userId;
    return this.index(req, res);
  }
}

module.exports = new ApplicationController();
