/**
 * Bir üye e-postasını ancak yeni adrese gelen kodla değiştirebilir. Aksi hâlde başkasının adresini
 * yazıp o kişinin GitHub ya da Google girişini kendi hesabına bağlatabilirdi.
 * Yönetici başkasının kaydını kodsuz düzeltebilir.
 */
const verificationService = require('../services/verificationService');

const purposeFor = (userId) => `email_change:${userId}`;

/** User.update için: yeni adresi onaylar ya da hata fırlatır. */
function emailConfirmer(req) {
  const isAdmin = String(req.authUser?.userRole || '').toLowerCase() === 'admin';
  return async (newEmail, userId) => {
    if (isAdmin) return;
    const code = req.body?.emailCode;
    let reason = 'E-postanı değiştirmek için yeni adresine gelen kodu yazman gerekiyor. Bunu Profilim sayfasından yapabilirsin.';
    if (code) {
      const check = await verificationService.verifyAndConsume(newEmail, code, purposeFor(userId));
      if (check.valid) return;
      reason = check.reason;
    }
    throw Object.assign(new Error(reason), { statusCode: 400, code: 'email_code_required' });
  };
}

module.exports = { emailConfirmer, purposeFor };
