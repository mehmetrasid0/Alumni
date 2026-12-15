/**
 * ============================================================================
 * Alumni Tracker — API Application Controller (ApiApplicationController)
 * ============================================================================
 * Architectural Layer: CONTROLLER (REST API JSON Response & Lifecycle)
 * Author: Mehmet Raşid Ünlüel (Istanbul University - YBS)
 * Specification Reference: DDD.md (Section 10)
 * 
 * Supports Direct & Nested REST API Routes:
 *   1. Direct Routes:
 *      - GET    /api/applications              (List all applications across system)
 *      - GET    /api/applications/:id          (Single application details)
 *      - POST   /api/applications              (Submit application)
 *      - PUT    /api/applications/:id          (Update application status/notes)
 *      - PATCH  /api/applications/:id          (Partial status mutation)
 *      - DELETE /api/applications/:id          (Withdraw application)
 * 
 *   2. Nested Job Sub-resource Routes (JobPosting 1:N Application):
 *      - GET    /api/jobs/:jobId/applications     (List all candidates for specific job)
 *      - POST   /api/jobs/:jobId/applications     (Apply directly to specific job)
 *      - GET    /api/jobs/:jobId/applications/:id (Verify candidate belonging to job)
 *      - PUT    /api/jobs/:jobId/applications/:id (Update candidate review for job)
 *      - DELETE /api/jobs/:jobId/applications/:id (Remove candidate from job)
 * 
 *   3. Nested User Sub-resource Routes (User 1:N Application):
 *      - GET    /api/users/:userId/applications   (List all applications by an alumnus)
 *      - GET    /api/users/:userId/applications/:id
 *      - DELETE /api/users/:userId/applications/:id
 * ============================================================================
 */

const Application = require('../models/Application');
const JobPosting = require('../models/JobPosting');
const User = require('../models/User');
const mailService = require('../services/mailService');
const { applicationFor } = require('../utils/privacy');
const { normalizeResumeUrl } = require('../middleware/privateUploads');

const STATUSES = ['submitted', 'under_review', 'shortlisted', 'interview_scheduled', 'rejected', 'accepted', 'withdrawn'];

class ApiApplicationController {
  /**
   * [GET /api/applications] or [GET /api/jobs/:jobId/applications] or [GET /api/users/:userId/applications]
   * [CRUD: READ ALL] List applications with dynamic route parameter scoping & RBAC isolation.
   */
  async getAll(req, res) {
    try {
      const jobId = req.params.jobId || req.query.jobId;
      let applicantId = req.params.userId || req.query.applicantId || req.query.userId;

      if (req.authUser) {
        const actorRole = String(req.authUser.userRole || '').toLowerCase();
        if (actorRole === 'alumni') {
          applicantId = req.authUser.id;
        }
      }

      const filters = {
        ...req.query,
        ...(jobId && { jobId }),
        ...(applicantId && { applicantId })
      };

      const applications = await Application.findAll(filters);

      return res.status(200).json({
        success: true,
        count: applications.length,
        context: {
          scopedJobId: jobId || null,
          scopedApplicantId: applicantId || null
        },
        data: applications.map((a) => applicationFor(a, req.authUser))
      });
    } catch (err) {
      console.error('[ApiApplicationController.getAll] Error:', err);
      return res.status(500).json({
        success: false,
        error: 'Failed to retrieve applications',
        message: err.message
      });
    }
  }

  /**
   * [GET /api/applications/:id] or nested
   * [CRUD: READ ONE] Retrieve a single application by ID with route validation.
   */
  async getById(req, res) {
    try {
      const application = await Application.findById(req.params.id);

      if (!application) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `Application with ID ${req.params.id} does not exist.`
        });
      }

      // Nested validation: ensure application belongs to scoped job
      if (req.params.jobId && application.jobId !== req.params.jobId) {
        return res.status(404).json({
          success: false,
          error: 'Scope Mismatch',
          message: `Application ${req.params.id} does not belong to job ${req.params.jobId}.`
        });
      }

      // Nested validation: ensure application belongs to scoped user
      if (req.params.userId && application.applicantId !== req.params.userId) {
        return res.status(404).json({
          success: false,
          error: 'Scope Mismatch',
          message: `Application ${req.params.id} does not belong to user ${req.params.userId}.`
        });
      }

      return res.status(200).json({
        success: true,
        data: applicationFor(application, req.authUser)
      });
    } catch (err) {
      console.error('[ApiApplicationController.getById] Error:', err);
      return res.status(500).json({
        success: false,
        error: 'Server Error',
        message: err.message
      });
    }
  }

  /**
   * [POST /api/applications] or [POST /api/jobs/:jobId/applications]
   * [CRUD: CREATE] Submit a candidate application.
   */
  async create(req, res) {
    try {
      const jobId = req.params.jobId || req.body.jobId || req.body.job_id;
      let applicantId = req.params.userId || req.body.applicantId || req.body.applicant_id || req.body.userId;

      if (req.authUser && req.authUser.id) {
        const actorRole = String(req.authUser.userRole || '').toLowerCase();
        const actorIds = [String(req.authUser.id), req.authUser.profileId ? String(req.authUser.profileId) : null].filter(Boolean);

        if (actorRole !== 'admin') {
          if (applicantId && !actorIds.includes(String(applicantId))) {
            res.locals.errorReason = 'Forbidden: cannot submit job application for another user.';
            return res.status(403).json({
              success: false,
              error: 'Forbidden',
              message: 'You can only submit job applications under your own account.'
            });
          }
          applicantId = req.authUser.id;
        } else if (!applicantId) {
          applicantId = req.authUser.id;
        }
      }

      // Normalize profileId -> users.id FK when needed
      if (applicantId) {
        const matchedUser = await User.findById(applicantId);
        if (matchedUser && matchedUser.userId) {
          applicantId = matchedUser.userId;
        }
      }

      if (!jobId || !applicantId) {
        return res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Both jobId and applicantId are required.'
        });
      }

      // Verify target job exists and is open
      const job = await JobPosting.findById(jobId);
      if (!job) {
        return res.status(404).json({
          success: false,
          error: 'Job Not Found',
          message: `Target job posting ${jobId} does not exist.`
        });
      }

      if (job.status === 'closed') {
        return res.status(400).json({
          success: false,
          error: 'Job Closed',
          message: 'This job opportunity is closed and no longer accepting applications.'
        });
      }

      // Status and notes belong to the reviewers: never take them from the submission
      const payload = {
        jobId,
        applicantId,
        resumeUrl: normalizeResumeUrl(req.body.resumeUrl || req.body.resume_url, applicantId),
        coverLetter: req.body.coverLetter || req.body.cover_letter
      };

      const newApplication = await Application.create(payload);

      return res.status(201).json({
        success: true,
        message: 'Job application submitted successfully.',
        data: newApplication
      });
    } catch (err) {
      if (err.code === 'DUPLICATE_APPLICATION' || err.statusCode === 409) {
        return res.status(409).json({
          success: false,
          error: 'Duplicate Application',
          message: err.message
        });
      }

      if (err.statusCode === 400) {
        return res.status(400).json({ success: false, error: err.message, message: err.message });
      }

      console.error('[ApiApplicationController.create] Error:', err);
      return res.status(500).json({
        success: false,
        error: 'Failed to submit application',
        message: err.message
      });
    }
  }

  /**
   * [PUT /api/applications/:id]
   * [CRUD: FULL UPDATE] Update candidate application status and recruiter evaluation notes.
   */
  async update(req, res) {
    try {
      const application = await Application.findById(req.params.id);

      if (!application) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `Application ${req.params.id} does not exist.`
        });
      }

      // Check nested scope
      if (req.params.jobId && application.jobId !== req.params.jobId) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden',
          message: 'Application does not belong to the specified job posting.'
        });
      }

      const { status, notes } = req.body || {};
      if (status !== undefined && !STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          error: 'Geçersiz başvuru durumu.',
          message: `Geçerli durumlar: ${STATUSES.join(', ')}`
        });
      }

      // Reviewers change the decision, never the candidate's own CV or letter
      const updated = await Application.update(req.params.id, { status, notes });

      // Dispatch non-blocking candidate status notification via Mailtrap API
      if (updated.status !== application.status) {
        mailService.sendApplicationStatusEmail(updated).catch((mailErr) => {
          console.error('[ApiApplicationController.update] Mailtrap notification failed:', mailErr.message);
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Application updated successfully.',
        data: updated
      });
    } catch (err) {
      console.error('[ApiApplicationController.update] Error:', err);
      return res.status(500).json({
        success: false,
        error: 'Update Failed',
        message: err.message
      });
    }
  }

  /**
   * [PATCH /api/applications/:id]
   * [CRUD: PARTIAL UPDATE] Partially update application status.
   */
  async patch(req, res) {
    return this.update(req, res);
  }

  /**
   * [DELETE /api/applications/:id]
   * [CRUD: DELETE] Withdraw application.
   */
  async delete(req, res) {
    try {
      const application = await Application.findById(req.params.id);

      if (!application) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `Application ${req.params.id} does not exist.`
        });
      }

      // Verify nested scoping
      if (req.params.jobId && application.jobId !== req.params.jobId) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden',
          message: 'Application does not belong to specified job posting.'
        });
      }

      if (req.params.userId && application.applicantId !== req.params.userId) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden',
          message: 'You can only withdraw your own applications.'
        });
      }

      const deleted = await Application.delete(req.params.id);

      return res.status(200).json({
        success: true,
        message: 'Application withdrawn successfully.',
        data: deleted
      });
    } catch (err) {
      console.error('[ApiApplicationController.delete] Error:', err);
      return res.status(500).json({
        success: false,
        error: 'Delete Failed',
        message: err.message
      });
    }
  }
}

module.exports = new ApiApplicationController();
