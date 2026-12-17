/**
 * Who may see which personal fields.
 *   - guest            : graduates only, directory fields (name, job, company, department, year, city, skills)
 *   - member           : + students, + e-mail of graduates who agreed to be asked
 *   - owner / staff    : everything
 * Student and graduate see the same fields: members pick that role themselves,
 * so it must never unlock anyone's personal data.
 */

const { normalizeRole } = require('./roles');

const STAFF_ROLES = ['admin', 'coordinator'];

function isStaff(viewer) {
  return Boolean(viewer && STAFF_ROLES.includes(String(viewer.userRole || '').toLowerCase()));
}

/** Students are listed for members only. */
function canSeeUser(user, viewer) {
  return Boolean(user) && (Boolean(viewer) || normalizeRole(user.userRole) !== 'student');
}

function publicUser(user, viewer) {
  if (!user) return user;
  if (isStaff(viewer) || (viewer && viewer.id === user.userId)) return user;
  const seesEmail = Boolean(viewer && user.openToQuestions);
  return {
    ...user,
    openToQuestions: viewer ? user.openToQuestions : undefined,
    phone: null,
    studentId: null,
    student_id: null,
    email: seesEmail ? user.email : null
  };
}

/** Evaluation notes are written for the reviewers, not for the candidate. */
function applicationFor(application, viewer) {
  if (!application || isStaff(viewer)) return application;
  return { ...application, notes: null };
}

/** Drafts and archived postings are for staff; a closed posting stays readable. */
function canSeeJob(job, viewer) {
  return Boolean(job) && (isStaff(viewer) || ['active', 'closed'].includes(job.status));
}

function canSeeAnnouncement(item, viewer) {
  return Boolean(item) && (isStaff(viewer) || item.status === 'published');
}

module.exports = { isStaff, canSeeUser, publicUser, applicationFor, canSeeJob, canSeeAnnouncement };
