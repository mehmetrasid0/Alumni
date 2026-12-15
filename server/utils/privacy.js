/**
 * Who may see which personal fields.
 *   - guest            : directory fields only (name, job, company, department, year, city, skills)
 *   - signed-in member : + e-mail
 *   - owner / staff    : everything
 */

const STAFF_ROLES = ['admin', 'coordinator'];

function isStaff(viewer) {
  return Boolean(viewer && STAFF_ROLES.includes(String(viewer.userRole || '').toLowerCase()));
}

function publicUser(user, viewer) {
  if (!user) return user;
  if (isStaff(viewer) || (viewer && viewer.id === user.userId)) return user;
  return {
    ...user,
    phone: null,
    studentId: null,
    student_id: null,
    email: viewer ? user.email : null
  };
}

/** Evaluation notes are written for the reviewers, not for the candidate. */
function applicationFor(application, viewer) {
  if (!application || isStaff(viewer)) return application;
  return { ...application, notes: null };
}

module.exports = { isStaff, publicUser, applicationFor };
