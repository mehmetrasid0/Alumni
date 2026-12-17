/**
 * ============================================================================
 * Alumni Tracker — Announcement Factory
 * ============================================================================
 * Architectural Layer: DATABASE / FACTORY (DDD Specification)
 * Author: Mehmet Raşid Ünlüel (Istanbul University - YBS)
 * ============================================================================
 */

const Factory = require('./Factory');
const db = require('../../db');

const BULLETINS = [
  ['Event', 'Beyazıt’ta bahar kahvaltısı', 'Bahar dönemi başlarken mezunlar ve öğrenciler aynı masada. Yer sınırlı, gelmeden önce haber ver.'],
  ['Event', 'Mezunlar derneği genel kurulu', 'Geçen yılın faaliyetleri konuşulacak ve yeni yönetim seçilecek. Bütün üyeler katılabilir.'],
  ['Career', 'Staj başvuruları için CV günü', 'İnsan kaynaklarında çalışan mezunlar CV’leri tek tek okuyup öneri verecek. CV’ni çıktı olarak getir.'],
  ['Career', 'Yönetici adayı programları tanıtımı', 'Üç şirketin yönetici adayı programını, programdan geçmiş mezunlar anlatıyor.'],
  ['Academic', 'Yüksek lisans bilgilendirme toplantısı', 'Başvuru koşulları, bilim sınavı ve tez süreci üzerine çevrim içi toplantı. Sorularını önceden gönderebilirsin.'],
  ['Academic', 'YBS sempozyumu için bildiri çağrısı', 'Bildiri özetleri bölüm sekreterliğine gönderilebilir. Öğrenci bildirileri için ayrı bir oturum var.'],
  ['Networking', 'Berlin ve Londra’daki mezunlar tanışıyor', 'Yurt dışında yaşayan mezunlar için çevrim içi tanışma. Taşınmayı düşünenler de katılabilir.'],
  ['Networking', 'Girişimci mezunlar masası', 'Kendi işini kuran mezunlar ilk yıllarını anlatıyor. Fikrini getir, geri bildirim al.'],
  ['General', 'Mezun kütüphane kartları yenileniyor', 'Kartının süresi dolduysa kütüphane girişinden yenileyebilirsin. Yanında kimliğin olsun.'],
  ['General', 'Rehberdeki bilgini güncelle', 'İş ya da şehir değiştirdiysen profilini güncelle. Öğrenciler sana doğru yerden ulaşsın.']
];

class AnnouncementFactory extends Factory {
  titles() {
    return BULLETINS.map(([, title]) => title);
  }

  definition(wanted) {
    const [category, title, content] = BULLETINS.find((b) => b[1] === wanted) || Factory.randomElement(BULLETINS);
    return {
      title,
      content,
      category,
      priority: Factory.randomElement(['low', 'medium', 'high']),
      status: 'published',
      target_audience: Factory.randomElement(['Bütün mezunlar', 'YBS mezunları', 'Mezunlar ve son sınıf öğrencileri']),
      pinned: false,
      created_at: Factory.randomDate(2025, 2026),
      updated_at: new Date().toISOString()
    };
  }

  pinned() {
    return this.state({ pinned: true });
  }

  urgent() {
    return this.state({ priority: 'urgent', pinned: true });
  }

  draft() {
    return this.state({ status: 'draft', pinned: false });
  }

  category(cat) {
    return this.state({ category: cat });
  }

  career() {
    return this.state({ category: 'Career', target_audience: 'Mezunlar ve son sınıf öğrencileri' });
  }

  event() {
    return this.state({ category: 'Event' });
  }

  /**
   * Persist announcement to PostgreSQL database.
   * @param {string} authorId - UUID referencing users.id
   * @param {Object} [overrides={}]
   * @returns {Promise<Object>}
   */
  async createForAuthor(authorId, overrides = {}) {
    const data = this.make(overrides);
    const res = await db.query(
      `INSERT INTO announcements (
        author_id, title, content, category, priority, status, target_audience, pinned, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        authorId,
        data.title,
        data.content,
        data.category,
        data.priority,
        data.status,
        data.target_audience,
        data.pinned,
        data.created_at
      ]
    );

    return res.rows[0];
  }
}

module.exports = new AnnouncementFactory();
