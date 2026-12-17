/**
 * Turns PostgreSQL constraint errors into messages a visitor can act on.
 * The original text stays on err.dbMessage for the logs.
 */
const CONSTRAINTS = {
  chk_users_email_format: 'E-posta adresi geçersiz.',
  idx_users_email_lower: 'Bu e-posta adresi zaten kayıtlı.',
  uq_alumni_student_id: 'Bu öğrenci numarası zaten kayıtlı.',
  chk_alumni_graduation_year: 'Mezuniyet yılı 1950 ile 2100 arasında olmalıdır.',
  chk_alumni_degree: 'Akademik derece geçersiz.',
  chk_job_postings_employment_type: 'Çalışma türü geçersiz.',
  chk_job_postings_work_mode: 'Çalışma yeri geçersiz.',
  chk_job_postings_experience_level: 'Deneyim düzeyi geçersiz.',
  chk_job_postings_status: 'İlan durumu geçersiz.',
  chk_job_postings_title_length: 'Pozisyon adı 3 ile 120 karakter arasında olmalıdır.',
  chk_job_postings_company_length: 'Şirket adı en az 2 karakter olmalıdır.'
};
const CODES = {
  22001: 'Alanlardan biri izin verilenden uzun.',
  22003: 'Sayı alanlarından biri geçersiz.',
  22007: 'Tarih alanlarından biri geçersiz.',
  22008: 'Tarih alanlarından biri geçersiz.',
  '22P02': 'Alanlardan birinin biçimi geçersiz.',
  23502: 'Zorunlu bir alan boş.',
  23505: 'Bu kayıt zaten var.',
  23514: 'Alanlardan birinin değeri geçersiz.'
};

function readableDbError(err) {
  const message = err && err.code && (CONSTRAINTS[err.constraint] || CODES[err.code]);
  if (!message || err.dbMessage) return err;
  err.dbMessage = err.message;
  err.message = message;
  err.statusCode = err.code === '23505' ? 409 : 400;
  return err;
}

module.exports = { readableDbError };
