/**
 * ============================================================================
 * Alumni Tracker — Job Posting Seeder
 * ============================================================================
 * Architectural Layer: DATABASE / SEEDER (DDD Specification)
 * Author: Mehmet Raşid Ünlüel (Istanbul University - YBS)
 * Specification Reference: DDD.md
 * ============================================================================
 */

const db = require('../../db');
const JobPostingFactory = require('../factories/JobPostingFactory');

/** Bugünden n gün sonrası. Örnek ilanların süresi hep ileride kalır. */
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

class JobPostingSeeder {
  /**
   * Run job posting seeding.
   * @param {Object} [options={}]
   * @param {number} [options.dynamicCount=5]
   * @returns {Promise<{coreJobs: number, factoryJobs: number}>}
   */
  static async run(options = {}) {
    const dynamicCount = options.dynamicCount || 5;

    // 1. Insert Core Anchor Job Postings (Decoupled from direct User FK; related via Applications M:N)
    const coreJobsData = [
      {
        title: 'Kıdemli Bulut Sistemleri Mühendisi',
        company_name: 'Google',
        department: 'Computer Engineering',
        location: 'Istanbul, Turkey',
        employment_type: 'Full-time',
        work_mode: 'Hybrid',
        experience_level: 'Senior',
        salary_range: '₺140,000 - ₺180,000 / ay',
        min_wage_multiplier: 5.50,
        process_duration: '3-4 hafta',
        description: 'Bulut altyapı ekibinde dağıtık depolama servislerini tasarlayıp geliştireceksin. Tasarım toplantılarını yürütecek, gecikmeye duyarlı servisleri iyileştirecek ve ekipteki yeni mühendislere yol göstereceksin.',
        requirements: 'Bilgisayar mühendisliği ya da yakın bir alandan mezuniyet. Dağıtık sistemlerde (Go ya da C++), Kubernetes ve gRPC ile en az 5 yıl deneyim.',
        skills: ['Go', 'Kubernetes', 'Distributed Systems', 'Cloud Architecture', 'Docker', 'gRPC'],
        application_url: 'https://careers.google.com/jobs/results/senior-cloud-engineer-istanbul',
        contact_email: 'ahmet.careers@google.com',
        deadline: inDays(45),
        status: 'active',
        views_count: 142
      },
      {
        title: 'Ürün Operasyonları Yöneticisi',
        company_name: 'Microsoft',
        department: 'Electrical & Electronics',
        location: 'Dublin, Ireland',
        employment_type: 'Full-time',
        work_mode: 'Remote',
        experience_level: 'Mid-Level',
        salary_range: '€85,000 - €105,000 / yıl',
        min_wage_multiplier: 4.25,
        process_duration: '1 ay',
        description: 'Kurumsal bulut müşterileri için ürün çıkışlarını ve yol haritasını yöneteceksin. Mühendislik, tasarım ve pazarlama ekipleri arasındaki işi düzenleyeceksin.',
        requirements: 'Kurumsal yazılımda en az 3 yıl ürün yönetimi deneyimi. Kullanıcı görüşmesi yapmış, ürün verisini yorumlayabilen biri.',
        skills: ['Product Strategy', 'Agile', 'Scrum', 'Cloud Solutions', 'User Research', 'Data Analytics'],
        application_url: 'https://careers.microsoft.com/jobs/product-manager-dublin',
        contact_email: 'elif.demir@microsoft.com',
        deadline: inDays(60),
        status: 'active',
        views_count: 89
      },
      {
        title: 'Lojistik Veri Analisti',
        company_name: 'Amazon',
        department: 'Industrial Engineering',
        location: 'Berlin, Germany',
        employment_type: 'Full-time',
        work_mode: 'On-site',
        experience_level: 'Mid-Level',
        salary_range: '€65,000 - €80,000 / yıl',
        description: 'Avrupa dağıtım ağının verisini inceleyecek, rota tahmin modelleri kuracak ve günlük raporları SQL, Python ve Tableau ile otomatik hâle getireceksin.',
        requirements: 'Endüstri mühendisliği, YBS ya da istatistik mezuniyeti. İyi SQL, Python (Pandas, NumPy) ve raporlama aracı deneyimi.',
        skills: ['SQL', 'Python', 'Tableau', 'Data Pipelines', 'Power BI', 'Operations Research'],
        application_url: 'https://amazon.jobs/en/jobs/data-analyst-berlin',
        contact_email: 'mehmet.kaya@amazon.de',
        deadline: inDays(30),
        status: 'active',
        views_count: 64
      },
      {
        title: 'Web Geliştirici (yeni mezun)',
        company_name: 'Avcılar Teknokent girişimi',
        department: 'Information Systems (YBS)',
        location: 'Istanbul, Turkey',
        employment_type: 'Full-time',
        work_mode: 'Hybrid',
        experience_level: 'Entry-Level',
        salary_range: '₺45,000 - ₺60,000 / ay',
        description: 'Teknokentteki küçük bir ekipte Node.js, Express ve PostgreSQL ile web uygulamaları geliştireceksin. İlk işin olabilir, ekipte sana yol gösterecek biri var.',
        requirements: 'YBS ya da bilgisayar mühendisliği mezuniyeti. JavaScript, ilişkisel veritabanı, REST API ve Git bilgisi.',
        skills: ['Node.js', 'Express', 'PostgreSQL', 'JavaScript', 'REST APIs', 'Docker'],
        application_url: 'https://istanbul.edu.tr/technopark/careers/junior-dev',
        contact_email: 'careers@alumni.edu',
        deadline: inDays(40),
        status: 'active',
        views_count: 210
      }
    ];

    // Aynı başlıklı ilan ikinci kez eklenmez.
    const existing = new Set((await db.query('SELECT title FROM job_postings')).rows.map((row) => row.title));
    let coreJobs = 0;
    for (const job of coreJobsData) {
      if (existing.has(job.title)) continue;
      await JobPostingFactory.create(job);
      existing.add(job.title);
      coreJobs++;
    }

    // 3. Insert Dynamic Factory Job Postings
    const fresh = JobPostingFactory.titles().filter((title) => !existing.has(title)).slice(0, dynamicCount);
    for (const title of fresh) await JobPostingFactory.create(JobPostingFactory.definition(title));

    return { coreJobs, factoryJobs: fresh.length };
  }
}

module.exports = JobPostingSeeder;
