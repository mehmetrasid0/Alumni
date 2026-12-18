/**
 * ============================================================================
 * Alumni Tracker — Admin Panel Controller (AdminController)
 * ============================================================================
 * Architectural Layer: CONTROLLER (Administrative Operations, RBAC & Date Control)
 * Specification Reference: DDD.md Section 8
 * Security: All routes guarded by requireAuth + requireAdmin.
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');
const db = require('../db');
const User = require('../models/User');
const { errorLogPath } = require('../middleware/logger');
const mailService = require('../services/mailService');

const { ROLES: ALLOWED_ROLES, roleLabel } = require('../utils/roles');

function parseValidDate(input) {
  if (input === null || input === undefined || input === '') return null;
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) {
    const err = new Error(`Invalid date value: '${input}'`);
    err.statusCode = 400;
    throw err;
  }
  return d.toISOString();
}

class AdminController {
  /**
   * [GET /api/admin/overview]
   * Aggregate real-time platform counts grouped by role and entity status.
   */
  async overview(req, res) {
    try {
      const [usersRes, annRes, jobsRes, appsRes] = await Promise.all([
        db.query(`
          SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE role = 'admin')::int AS admins,
            COUNT(*) FILTER (WHERE role = 'coordinator')::int AS coordinators,
            COUNT(*) FILTER (WHERE role = 'alumni')::int AS alumni,
            COUNT(*) FILTER (WHERE role = 'student')::int AS students
          FROM users
        `),
        db.query(`
          SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'published')::int AS published,
            COUNT(*) FILTER (WHERE status = 'draft')::int AS drafts,
            COUNT(*) FILTER (WHERE status = 'archived')::int AS archived
          FROM announcements
        `),
        db.query(`
          SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'active')::int AS active,
            COUNT(*) FILTER (WHERE status = 'closed')::int AS closed
          FROM job_postings
        `),
        db.query(`
          SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'submitted')::int AS submitted,
            COUNT(*) FILTER (WHERE status = 'under_review')::int AS under_review,
            COUNT(*) FILTER (WHERE status = 'interview_scheduled')::int AS interview,
            COUNT(*) FILTER (WHERE status = 'accepted')::int AS accepted,
            COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected
          FROM applications
        `)
      ]);

      return res.status(200).json({
        success: true,
        actor: req.authUser,
        data: {
          users: usersRes.rows[0],
          announcements: annRes.rows[0],
          jobs: jobsRes.rows[0],
          applications: appsRes.rows[0],
          serverTime: new Date().toISOString(),
          uptimeSeconds: Math.floor(process.uptime())
        }
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Failed to load admin overview'
      });
    }
  }

  /**
   * [PATCH /api/admin/users/:id/role]
   * Assign system RBAC role ('student' | 'alumni' | 'coordinator' | 'admin') to any account.
   */
  async updateUserRole(req, res) {
    try {
      const targetUser = await User.findById(req.params.id);
      if (!targetUser) {
        return res.status(404).json({
          success: false,
          error: `User with ID ${req.params.id} not found`
        });
      }

      const rawRole = req.body.userRole || req.body.user_role || req.body.role;
      const normalizedRole = rawRole ? String(rawRole).trim().toLowerCase() : '';

      if (!ALLOWED_ROLES.includes(normalizedRole)) {
        return res.status(400).json({
          success: false,
          error: `Rol geçersiz. Seçenekler: ${ALLOWED_ROLES.join(', ')}`
        });
      }

      await db.query(
        `UPDATE users SET role = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [normalizedRole, targetUser.userId]
      );

      const updated = await User.findById(targetUser.userId);

      // Dispatch non-blocking RBAC role change notice via Mailtrap API
      mailService.sendRoleChangeEmail(updated, normalizedRole).catch((mailErr) => {
        console.error('[AdminController.updateUserRole] Mailtrap notification failed:', mailErr.message);
      });

      return res.status(200).json({
        success: true,
        message: `${updated.name} artık ${roleLabel(normalizedRole).toLocaleLowerCase('tr')}.`,
        data: updated
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        error: err.message || 'Failed to update user role'
      });
    }
  }

  /**
   * [PATCH /api/admin/dates/:resource/:id]
   * Administrative date & data adjustment endpoint supporting:
   *   - announcements : createdAt / created_at, updatedAt, status, pinned, priority
   *   - jobs          : deadline, createdAt / created_at, status
   *   - applications  : appliedAt / applied_at, status, notes
   *   - users         : createdAt / created_at, graduationYear / graduation_year
   */
  async updateRecordDates(req, res) {
    try {
      const resource = String(req.params.resource || '').trim().toLowerCase();
      const id = req.params.id;
      const body = req.body || {};

      if (resource === 'announcements') {
        const createdAt = body.createdAt !== undefined ? parseValidDate(body.createdAt)
          : (body.created_at !== undefined ? parseValidDate(body.created_at) : undefined);
        const sets = [];
        const params = [];
        let idx = 1;

        if (createdAt !== undefined) {
          sets.push(`created_at = $${idx++}`);
          params.push(createdAt);
        }
        if (body.status !== undefined) {
          sets.push(`status = $${idx++}`);
          params.push(String(body.status).trim());
        }
        if (body.priority !== undefined) {
          sets.push(`priority = $${idx++}`);
          params.push(String(body.priority).trim());
        }
        if (body.pinned !== undefined) {
          sets.push(`pinned = $${idx++}`);
          params.push(Boolean(body.pinned));
        }

        if (sets.length === 0) {
          return res.status(400).json({ success: false, error: 'No fields provided for update' });
        }

        sets.push(`updated_at = CURRENT_TIMESTAMP`);
        params.push(parseInt(id, 10));

        const result = await db.query(
          `UPDATE announcements SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
          params
        );
        if (result.rows.length === 0) {
          return res.status(404).json({ success: false, error: `Announcement ${id} not found` });
        }
        return res.status(200).json({
          success: true,
          message: 'Announcement date/fields updated successfully',
          data: result.rows[0]
        });
      }

      if (resource === 'jobs') {
        const deadlineRaw = body.deadline !== undefined ? body.deadline : undefined;
        const createdAt = body.createdAt !== undefined ? parseValidDate(body.createdAt)
          : (body.created_at !== undefined ? parseValidDate(body.created_at) : undefined);

        const sets = [];
        const params = [];
        let idx = 1;

        if (deadlineRaw !== undefined) {
          const parsedDeadline = deadlineRaw === null || deadlineRaw === '' ? null : parseValidDate(deadlineRaw);
          sets.push(`deadline = $${idx++}`);
          params.push(parsedDeadline ? parsedDeadline.split('T')[0] : null);
        }
        if (createdAt !== undefined) {
          sets.push(`created_at = $${idx++}`);
          params.push(createdAt);
        }
        if (body.status !== undefined) {
          sets.push(`status = $${idx++}`);
          params.push(String(body.status).trim());
        }

        if (sets.length === 0) {
          return res.status(400).json({ success: false, error: 'No fields provided for update' });
        }

        sets.push(`updated_at = CURRENT_TIMESTAMP`);
        params.push(id);

        const result = await db.query(
          `UPDATE job_postings SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
          params
        );
        if (result.rows.length === 0) {
          return res.status(404).json({ success: false, error: `Job posting ${id} not found` });
        }
        return res.status(200).json({
          success: true,
          message: 'Job posting date/fields updated successfully',
          data: result.rows[0]
        });
      }

      if (resource === 'applications') {
        const appliedAt = body.appliedAt !== undefined ? parseValidDate(body.appliedAt)
          : (body.applied_at !== undefined ? parseValidDate(body.applied_at) : undefined);

        const sets = [];
        const params = [];
        let idx = 1;

        if (appliedAt !== undefined) {
          sets.push(`applied_at = $${idx++}`);
          params.push(appliedAt);
        }
        if (body.status !== undefined) {
          sets.push(`status = $${idx++}`);
          params.push(String(body.status).trim());
        }
        if (body.notes !== undefined) {
          sets.push(`notes = $${idx++}`);
          params.push(body.notes);
        }

        if (sets.length === 0) {
          return res.status(400).json({ success: false, error: 'No fields provided for update' });
        }

        sets.push(`updated_at = CURRENT_TIMESTAMP`);
        params.push(id);

        const result = await db.query(
          `UPDATE applications SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
          params
        );
        if (result.rows.length === 0) {
          return res.status(404).json({ success: false, error: `Application ${id} not found` });
        }
        return res.status(200).json({
          success: true,
          message: 'Application date/fields updated successfully',
          data: result.rows[0]
        });
      }

      if (resource === 'users') {
        const target = await User.findById(id);
        if (!target) {
          return res.status(404).json({ success: false, error: `User ${id} not found` });
        }

        const createdAt = body.createdAt !== undefined ? parseValidDate(body.createdAt)
          : (body.created_at !== undefined ? parseValidDate(body.created_at) : undefined);
        const gradYear = body.graduationYear !== undefined ? parseInt(body.graduationYear, 10)
          : (body.graduation_year !== undefined ? parseInt(body.graduation_year, 10) : undefined);

        if (createdAt !== undefined) {
          await db.query(
            `UPDATE users SET created_at = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
            [createdAt, target.userId]
          );
          if (target.profileId) {
            await db.query(
              `UPDATE alumni_profiles SET created_at = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
              [createdAt, target.profileId]
            );
          }
        }

        if (gradYear !== undefined && !Number.isNaN(gradYear) && target.profileId) {
          await db.query(
            `UPDATE alumni_profiles SET graduation_year = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
            [gradYear, target.profileId]
          );
        }

        const refreshed = await User.findById(target.userId);
        return res.status(200).json({
          success: true,
          message: 'User dates updated successfully',
          data: refreshed
        });
      }

      return res.status(400).json({
        success: false,
        error: `Unsupported resource '${resource}'. Allowed: announcements, jobs, applications, users`
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        error: err.message || 'Failed to update record dates'
      });
    }
  }

  /**
   * [GET /api/admin/logs]
   * Return trailing entries from logs/error.logs for security/error audit.
   */
  async getErrorLogs(req, res) {
    try {
      if (!fs.existsSync(errorLogPath)) {
        return res.status(200).json({ success: true, count: 0, entries: [] });
      }
      const raw = fs.readFileSync(errorLogPath, 'utf8');
      const chunks = raw
        .split('-'.repeat(80))
        .map(s => s.trim())
        .filter(Boolean);
      const recent = chunks.slice(-50).reverse();

      return res.status(200).json({
        success: true,
        count: recent.length,
        totalLogged: chunks.length,
        entries: recent
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Failed to read error logs'
      });
    }
  }

  /**
   * [GET /api/admin/mail/status]
   * Inspect active Mailtrap API provider settings (without exposing secrets).
   */
  async getMailStatus(req, res) {
    return res.status(200).json({
      success: true,
      data: mailService.getStatus()
    });
  }

  /**
   * [POST /api/admin/mail/test]
   * Send a diagnostic test email through the Mailtrap API provider.
   */
  async sendTestMail(req, res) {
    try {
      const targetEmail = (req.body && req.body.to) || (req.authUser && req.authUser.email);
      if (!targetEmail) {
        return res.status(400).json({ success: false, error: 'Recipient email (to) is required' });
      }

      const result = await mailService.sendMail({
        to: targetEmail,
        subject: (req.body && req.body.subject) || 'Alumni Tracker — Mailtrap API Test',
        text: (req.body && req.body.text) || 'This diagnostic message confirms Mailtrap API integration for Alumni Tracker (IU YBS).',
        category: 'Admin Diagnostic'
      });

      return res.status(200).json({
        success: true,
        message: result.sent ? 'Test email dispatched via Mailtrap API' : 'Mailtrap API not configured; logged to mail.logs',
        data: result
      });
    } catch (err) {
      return res.status(err.statusCode || 502).json({
        success: false,
        error: err.message || 'Mailtrap dispatch failed'
      });
    }
  }

  /**
   * [POST /api/admin/mail/send]
   * Send a custom email from the Admin Panel to a single user/email or by RBAC role group.
   */
  async sendCustomMail(req, res) {
    try {
      const body = req.body || {};
      const targetType = String(body.targetType || 'single').trim().toLowerCase();
      const subject = body.subject ? String(body.subject).trim() : '';
      const text = body.text ? String(body.text).trim() : '';
      const category = body.category ? String(body.category).trim() : 'Admin Broadcast';

      if (!subject || !text) {
        return res.status(400).json({
          success: false,
          error: 'Konu (subject) ve mesaj içeriği (text) zorunludur.'
        });
      }

      let recipients = [];
      if (targetType === 'role') {
        const targetRole = String(body.role || 'all').trim().toLowerCase();
        const sql = targetRole === 'all'
          ? `SELECT u.email, COALESCE(p.full_name, u.email) AS name FROM users u LEFT JOIN alumni_profiles p ON p.user_id = u.id ORDER BY u.created_at DESC`
          : `SELECT u.email, COALESCE(p.full_name, u.email) AS name FROM users u LEFT JOIN alumni_profiles p ON p.user_id = u.id WHERE u.role = $1 ORDER BY u.created_at DESC`;
        const qRes = targetRole === 'all' ? await db.query(sql) : await db.query(sql, [targetRole]);
        recipients = qRes.rows;
      } else {
        const toEmail = body.to ? String(body.to).trim() : '';
        if (!toEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
          return res.status(400).json({
            success: false,
            error: 'Lütfen geçerli bir alıcı e-posta adresi giriniz.'
          });
        }
        recipients = [{ email: toEmail, name: body.toName || toEmail }];
      }

      if (recipients.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Seçilen hedef grupta kayıtlı kullanıcı bulunamadı.'
        });
      }

      const escapedHtml = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br>');

      const html = `
        <div style="font-family: Arial, sans-serif; color: #0A0A0A; max-width: 580px; margin: 0 auto; padding: 24px; border: 1px solid #DFDCD2; border-radius: 14px; background: #F1EFE6;">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #0284C7; margin-bottom: 6px;">İstanbul Üniversitesi • İktisat Fakültesi • YBS</div>
          <h2 style="margin: 0 0 14px 0; color: #2B2924;">${subject.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</h2>
          <div style="background: #FFFFFF; padding: 16px; border-radius: 10px; border: 1px solid #EAE7DD; line-height: 1.65; font-size: 14px;">
            ${escapedHtml}
          </div>
          <p style="font-size: 12px; color: #6E6A61; margin-top: 16px;">Bu e-posta Alumni Tracker Yönetim Paneli üzerinden gönderilmiştir.</p>
        </div>
      `;

      const results = [];
      let sentCount = 0;
      let failedCount = 0;

      for (const r of recipients) {
        try {
          const out = await mailService.sendMail({
            to: r.email,
            toName: r.name,
            subject,
            text,
            html,
            category
          });
          if (out.sent) sentCount++;
          results.push({ email: r.email, sent: Boolean(out.sent), skipped: Boolean(out.skipped), response: out.response || out.reason });
        } catch (sendErr) {
          failedCount++;
          results.push({ email: r.email, sent: false, error: sendErr.message });
        }
      }

      const allFailed = sentCount === 0 && failedCount > 0;
      return res.status(allFailed ? 502 : 200).json({
        success: !allFailed,
        message: `${sentCount} alıcıya gönderildi${failedCount > 0 ? `, ${failedCount} başarısız` : ''}.`,
        summary: { total: recipients.length, sentCount, failedCount },
        results
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        error: err.message || 'E-posta gönderimi sırasında hata oluştu.'
      });
    }
  }

  /**
   * [GET /api/admin/mail/logs]
   * Stream recent Mailtrap dispatch audit records from server/logs/mail.logs.
   */
  async getMailLogs(req, res) {
    try {
      const mailLogPath = path.join(__dirname, '..', 'logs', 'mail.logs');
      if (!fs.existsSync(mailLogPath)) {
        return res.status(200).json({ success: true, count: 0, entries: [] });
      }
      const lines = fs.readFileSync(mailLogPath, 'utf8')
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean)
        .slice(-30)
        .reverse();
      return res.status(200).json({ success: true, count: lines.length, entries: lines });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message || 'Mail logları okunamadı' });
    }
  }
}

module.exports = new AdminController();
