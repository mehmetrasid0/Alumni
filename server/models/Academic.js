/**
 * YBS akademik kadrosu (DDD.md 5.7). Liste bölümün resmî sayfasından alınır, yönetici günceller.
 */
const db = require('../db');

const fail = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

function format(row) {
  return {
    id: row.id,
    name: row.full_name,
    title: row.title,
    duty: row.duty || null,
    profileUrl: row.profile_url || null,
    projects: row.projects || [],
    sortOrder: row.sort_order,
    updatedAt: row.updated_at
  };
}

const unique = (err) => {
  if (err.code === '23505') throw fail('Bu adla bir akademisyen zaten var.', 409);
  throw err;
};

const text = (value, max) => (value === null || value === undefined ? '' : String(value).trim().slice(0, max));

function clean(data) {
  const out = {};
  if (data.name !== undefined) out.full_name = text(data.name, 150);
  if (data.title !== undefined) out.title = text(data.title, 60);
  if (data.duty !== undefined) out.duty = text(data.duty, 120) || null;
  if (data.profileUrl !== undefined) {
    out.profile_url = text(data.profileUrl, 255) || null;
    if (out.profile_url && !/^https?:\/\//i.test(out.profile_url)) throw fail('Profil bağlantısı http:// ya da https:// ile başlamalı.');
  }
  if (data.sortOrder !== undefined) {
    out.sort_order = Number(data.sortOrder);
    if (!Number.isInteger(out.sort_order)) throw fail('Sıra bir tam sayı olmalı.');
  }
  if (data.projects !== undefined) {
    if (!Array.isArray(data.projects)) throw fail('Projeler bir liste olmalı.');
    out.projects = JSON.stringify(data.projects.slice(0, 60).map((p) => ({
      name: text(p && p.name, 300), support: text(p && p.support, 120), period: text(p && p.period, 40), role: text(p && p.role, 60)
    })).filter((p) => p.name));
  }
  for (const key of ['full_name', 'title']) {
    if (out[key] === '') throw fail('Ad soyad ve unvan boş olamaz.');
  }
  return out;
}

class AcademicModel {
  async findAll() {
    const { rows } = await db.query('SELECT * FROM academics ORDER BY sort_order, full_name');
    return rows.map(format);
  }

  async create(data = {}) {
    const row = clean(data);
    if (!row.full_name || !row.title) throw fail('Ad soyad ve unvan zorunlu.');
    const keys = Object.keys(row);
    const { rows } = await db.query(
      `INSERT INTO academics (${keys.join(', ')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`,
      keys.map((k) => row[k])
    ).catch(unique);
    return format(rows[0]);
  }

  async update(id, data = {}) {
    const row = clean(data);
    const keys = Object.keys(row);
    if (!keys.length) throw fail('Değiştirilecek alan yok.');
    const { rows } = await db.query(
      `UPDATE academics SET ${keys.map((k, i) => `${k} = $${i + 1}`).join(', ')} WHERE id = $${keys.length + 1} RETURNING *`,
      [...keys.map((k) => row[k]), id]
    ).catch(unique);
    if (!rows.length) throw fail('Kayıt bulunamadı.', 404);
    return format(rows[0]);
  }

  async delete(id) {
    const { rowCount } = await db.query('DELETE FROM academics WHERE id = $1', [id]);
    if (!rowCount) throw fail('Kayıt bulunamadı.', 404);
  }
}

module.exports = new AcademicModel();
