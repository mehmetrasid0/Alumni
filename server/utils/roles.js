/**
 * Hesap rolleri (users.role). Üyeler kendi hesabını öğrenci ve mezun arasında değiştirebilir,
 * koordinatör ve yönetici rolünü yalnızca yönetici verir.
 */
const ROLES = ['student', 'alumni', 'coordinator', 'admin'];
const MEMBER_ROLES = ['student', 'alumni'];
const ROLE_LABELS = { student: 'Öğrenci', alumni: 'Mezun', coordinator: 'Koordinatör', admin: 'Yönetici' };

const normalizeRole = (value) => String(value || '').trim().toLowerCase();
const isMemberRole = (value) => MEMBER_ROLES.includes(normalizeRole(value));
const roleLabel = (value) => ROLE_LABELS[normalizeRole(value)] || 'Üye';

module.exports = { ROLES, MEMBER_ROLES, ROLE_LABELS, normalizeRole, isMemberRole, roleLabel };
