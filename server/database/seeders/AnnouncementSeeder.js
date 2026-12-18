/**
 * ============================================================================
 * Alumni Tracker — Announcement Seeder
 * ============================================================================
 * Architectural Layer: DATABASE / SEEDER (DDD Specification)
 * Author: Mehmet Raşid Ünlüel (Istanbul University - YBS)
 * ============================================================================
 */

const db = require('../../db');
const AnnouncementFactory = require('../factories/AnnouncementFactory');

class AnnouncementSeeder {
  /**
   * Run the Announcement Seeder.
   * @param {string} authorId - UUID of the publishing user (Admin)
   * @param {Object} [options={}]
   * @param {number} [options.dynamicCount=5] - Number of random announcements to generate via Factory
   * @returns {Promise<Object>}
   */
  async run(authorId, options = {}) {
    const dynamicCount = options.dynamicCount !== undefined ? options.dynamicCount : 5;
    console.log('  🌱 [AnnouncementSeeder] Seeding core announcements...');

    const coreAnnouncements = [
      {
        title: 'YBS mezunlar buluşması 2026',
        content: 'Bu yılki mezunlar buluşması Beyazıt Kampüsü’nde. Konuşmalar, akşam yemeği ve kampüs turu var. Eski sıra arkadaşını da getir.',
        category: 'Event',
        priority: 'high',
        status: 'published',
        targetAudience: 'Bütün mezunlar ve akademisyenler',
        pinned: true,
        createdAt: '2026-09-15 09:00:00+03'
      },
      {
        title: 'Teknoloji kariyer günü',
        content: 'Teknoloji şirketlerinde çalışan mezunlar stantlarda olacak, staj ve ilk iş sorularını yanıtlayacak. Katılmak için önceden kayıt gerekiyor.',
        category: 'Career',
        priority: 'urgent',
        status: 'published',
        targetAudience: 'Mezunlar ve son sınıf öğrencileri',
        pinned: true,
        createdAt: '2026-09-20 11:30:00+03'
      },
      {
        title: 'Konuk ders: Yapay zekâ ve kurumsal mimari',
        content: 'Bir mezunumuz, kurumlarda yapay zekâ projelerinin nasıl yürüdüğünü kendi örnekleriyle anlatacak.',
        category: 'Academic',
        priority: 'medium',
        status: 'published',
        targetAudience: 'Management Information Systems (YBS)',
        pinned: false,
        createdAt: '2026-09-28 14:15:00+03'
      },
      {
        title: 'Güz dönemi mentorluk başvuruları açıldı',
        content: '3. ve 4. sınıf öğrencilerine iş hayatına geçişte yol gösterecek mezunlar arıyoruz. Ayda bir saat ayırman yeterli.',
        category: 'Networking',
        priority: 'high',
        status: 'published',
        targetAudience: 'En az 2 yıl deneyimli mezunlar',
        pinned: false,
        createdAt: '2026-10-01 08:45:00+03'
      },
      {
        title: 'Ders programı için mezun anketi',
        content: 'Bölümde hangi dersler işine yaradı, hangisi eksikti? Yanıtların ders programı güncellenirken kullanılacak.',
        category: 'General',
        priority: 'low',
        status: 'draft',
        targetAudience: 'Bütün mezunlar',
        pinned: false,
        createdAt: '2026-10-05 16:20:00+03'
      }
    ];

    // Aynı başlıklı duyuru ikinci kez eklenmez.
    const existing = new Set((await db.query('SELECT title FROM announcements')).rows.map((row) => row.title));
    let coreCount = 0;
    for (const a of coreAnnouncements) {
      if (existing.has(a.title)) continue;
      await db.query(
        `INSERT INTO announcements (
          author_id, title, content, category, priority, status, target_audience, pinned, created_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT DO NOTHING`,
        [
          authorId, a.title, a.content, a.category, a.priority,
          a.status, a.targetAudience, a.pinned, a.createdAt
        ]
      );
      coreCount++;
    }

    let factoryCount = 0;
    if (dynamicCount > 0) {
      console.log(`  🎲 [AnnouncementFactory] Generating ${dynamicCount} dynamic bulletins via Factory...`);
      const fresh = AnnouncementFactory.titles().filter((title) => !existing.has(title)).slice(0, dynamicCount);
      for (const title of fresh) {
        await AnnouncementFactory.createForAuthor(authorId, AnnouncementFactory.definition(title));
        factoryCount++;
      }
    }

    return { coreAnnouncements: coreCount, factoryAnnouncements: factoryCount };
  }
}

module.exports = new AnnouncementSeeder();
