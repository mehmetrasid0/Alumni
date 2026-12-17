/**
 * ============================================================================
 * Alumni Tracker — Job Posting Factory
 * ============================================================================
 * Architectural Layer: DATABASE / FACTORY (DDD Specification)
 * Author: Mehmet Raşid Ünlüel (Istanbul University - YBS)
 * Specification Reference: DDD.md
 * ============================================================================
 */

const Factory = require('./Factory');
const db = require('../../db');

const ROLES = [
  {
    title: 'Kıdemli Bulut Sistemleri Mühendisi',
    company: 'Google',
    department: 'Computer Engineering',
    location: 'Istanbul, Turkey',
    type: 'Full-time',
    mode: 'Hybrid',
    level: 'Senior',
    salary: '₺140,000 - ₺180,000 / ay',
    multiplier: 5.50,
    duration: '3-4 hafta',
    skills: ['Go', 'Kubernetes', 'Distributed Systems', 'Cloud Architecture', 'Docker', 'gRPC'],
    domain: 'google.com'
  },
  {
    title: 'Ürün Operasyonları Yöneticisi',
    company: 'Microsoft',
    department: 'Electrical & Electronics',
    location: 'Dublin, Ireland',
    type: 'Full-time',
    mode: 'Remote',
    level: 'Mid-Level',
    salary: '€85,000 - €105,000 / yıl',
    multiplier: 4.25,
    duration: '1 ay',
    skills: ['Product Strategy', 'Agile', 'Scrum', 'Cloud Solutions', 'User Research', 'Data Analytics'],
    domain: 'microsoft.com'
  },
  {
    title: 'Lojistik Veri Analisti',
    company: 'Amazon',
    department: 'Industrial Engineering',
    location: 'Berlin, Germany',
    type: 'Full-time',
    mode: 'On-site',
    level: 'Mid-Level',
    salary: '€65,000 - €80,000 / yıl',
    multiplier: 3.50,
    duration: '3 hafta',
    skills: ['SQL', 'Python', 'Tableau', 'Data Pipelines', 'Power BI', 'Operations Research'],
    domain: 'amazon.com'
  },
  {
    title: 'Kıdemli Arayüz Geliştirici',
    company: 'Meta',
    department: 'Computer Engineering',
    location: 'London, United Kingdom',
    type: 'Full-time',
    mode: 'Hybrid',
    level: 'Senior',
    salary: '£90,000 - £115,000 / yıl',
    multiplier: 4.75,
    duration: '2-3 hafta',
    skills: ['React', 'TypeScript', 'Next.js', 'Web Performance', 'GraphQL', 'TailwindCSS'],
    domain: 'meta.com'
  },
  {
    title: 'Web Geliştirici (yeni mezun)',
    company: 'Avcılar Teknokent girişimi',
    department: 'Information Systems (YBS)',
    location: 'Istanbul, Turkey',
    type: 'Full-time',
    mode: 'Hybrid',
    level: 'Entry-Level',
    salary: '₺45,000 - ₺60,000 / ay',
    multiplier: 2.25,
    duration: '2 hafta',
    skills: ['Node.js', 'Express', 'PostgreSQL', 'JavaScript', 'REST APIs', 'Docker'],
    domain: 'istanbul.edu.tr'
  },
  {
    title: 'iOS Geliştirici',
    company: 'Apple',
    department: 'Software Engineering',
    location: 'Cupertino, United States',
    type: 'Full-time',
    mode: 'On-site',
    level: 'Senior',
    salary: '$150,000 - $185,000 / yıl',
    multiplier: 6.00,
    duration: '4 hafta',
    skills: ['Swift', 'SwiftUI', 'Combine', 'iOS SDK', 'CoreData', 'CI/CD'],
    domain: 'apple.com'
  },
  {
    title: 'İş Zekâsı Stajyeri',
    company: 'Trendyol Group',
    department: 'Information Systems (YBS)',
    location: 'Istanbul, Turkey',
    type: 'Internship',
    mode: 'Hybrid',
    level: 'Internship',
    salary: '₺25,000 - ₺32,000 / ay',
    multiplier: 1.25,
    duration: '10 gün',
    skills: ['SQL', 'Python', 'Power BI', 'Excel Modeling', 'E-commerce Analytics'],
    domain: 'trendyol.com'
  }
];

class JobPostingFactory extends Factory {
  titles() {
    return ROLES.map((role) => role.title);
  }

  definition(title) {
    const pick = ROLES.find((role) => role.title === title) || Factory.randomElement(ROLES);
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + Math.floor(Math.random() * 60) + 15);

    return {
      title: pick.title,
      company_name: pick.company,
      department: pick.department,
      location: pick.location,
      employment_type: pick.type,
      work_mode: pick.mode,
      experience_level: pick.level,
      salary_range: pick.salary,
      min_wage_multiplier: pick.multiplier || 2.50,
      process_duration: pick.duration || '2-3 hafta',
      description: `${pick.company} ekibinde ${pick.title} olarak çalışacaksın. Ürün, tasarım ve mühendislik ekipleriyle birlikte, her gün kullanılan bir ürünü geliştireceksin.`,
      requirements: `İlgili bir bölümden mezuniyet ya da benzer bir deneyim. ${pick.skills.slice(0, 3).join(', ')} bilgisi.`,
      skills: pick.skills,
      application_url: `https://careers.${pick.domain}/jobs/${Factory.slug(pick.title)}`,
      contact_email: `careers@${pick.domain}`,
      deadline: deadline.toISOString().split('T')[0],
      status: 'active',
      views_count: Math.floor(Math.random() * 250) + 15,
      created_at: Factory.randomDate(2025, 2026),
      updated_at: new Date().toISOString()
    };
  }

  remote() {
    return this.state({ work_mode: 'Remote' });
  }

  hybrid() {
    return this.state({ work_mode: 'Hybrid' });
  }

  onsite() {
    return this.state({ work_mode: 'On-site' });
  }

  internship() {
    return this.state({ employment_type: 'Internship', experience_level: 'Internship' });
  }

  senior() {
    return this.state({ experience_level: 'Senior' });
  }

  draft() {
    return this.state({ status: 'draft' });
  }

  closed() {
    return this.state({ status: 'closed' });
  }

  /**
   * Persist job posting to PostgreSQL database.
   * @param {Object} [overrides={}]
   * @returns {Promise<Object>}
   */
  async create(overrides = {}) {
    const data = this.make(overrides);
    const res = await db.query(
      `INSERT INTO job_postings (
        title, company_name, department, location, employment_type,
        work_mode, experience_level, salary_range, min_wage_multiplier, process_duration,
        description, requirements, skills, application_url, contact_email, deadline,
        status, views_count, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      RETURNING *`,
      [
        data.title,
        data.company_name,
        data.department,
        data.location,
        data.employment_type,
        data.work_mode,
        data.experience_level,
        data.salary_range,
        data.min_wage_multiplier,
        data.process_duration,
        data.description,
        data.requirements,
        JSON.stringify(data.skills),
        data.application_url,
        data.contact_email,
        data.deadline,
        data.status,
        data.views_count,
        data.created_at
      ]
    );

    return res.rows[0];
  }

  /**
   * For backwards compatibility.
   */
  async createForPoster(posterId, overrides = {}) {
    return this.create(overrides);
  }
}

module.exports = new JobPostingFactory();
