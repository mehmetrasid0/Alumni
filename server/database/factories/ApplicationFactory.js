/**
 * ============================================================================
 * Alumni Tracker — Application Factory
 * ============================================================================
 * Architectural Layer: DATABASE / FACTORY (DDD Specification)
 * Author: Mehmet Raşid Ünlüel (Istanbul University - YBS)
 * Specification Reference: DDD.md
 * ============================================================================
 */

class ApplicationFactory {
  static coverLetters = [
    'Merhaba, YBS mezunuyum. Web geliştirme ve veri tarafında edindiğim deneyimi ekibinizde kullanmak isterim.',
    'Merhaba, ilanı mezun sitesinde gördüm. Arka uç geliştirme deneyimim aradığınız özelliklerle örtüşüyor.',
    'Merhaba, 3 yıldır benzer bir görevde çalışıyorum. Uygun olursanız kısa bir görüşme yapmak isterim.',
    'Merhaba, CV’mi ekledim. Sorularınız olursa memnuniyetle yanıtlarım.'
  ];

  static recruiterNotes = [
    'Staj deneyimi ilanla uyumlu.',
    'Teknik görüşmesi iyi geçti, son görüşmeye çağrılabilir.',
    'Portfolyosunda PostgreSQL ve Express projeleri var.',
    'Ekip yöneticisi inceliyor.',
    'İletişimi güçlü, istekli.'
  ];

  constructor(attributes = {}) {
    this.attributes = {
      resumeUrl: 'https://storage.alumni.edu/resumes/alumnus-cv.pdf',
      coverLetter: ApplicationFactory.coverLetters[Math.floor(Math.random() * ApplicationFactory.coverLetters.length)],
      status: 'submitted',
      notes: null,
      ...attributes
    };
  }

  shortlisted() {
    this.attributes.status = 'shortlisted';
    this.attributes.notes = 'CV incelemesinden sonra ön elemeyi geçti.';
    return this;
  }

  underReview() {
    this.attributes.status = 'under_review';
    this.attributes.notes = 'İlk inceleme sürüyor.';
    return this;
  }

  interviewScheduled() {
    this.attributes.status = 'interview_scheduled';
    this.attributes.notes = 'Görüntülü görüşme daveti gönderildi.';
    return this;
  }

  accepted() {
    this.attributes.status = 'accepted';
    this.attributes.notes = 'Adaya teklif yapıldı.';
    return this;
  }

  make(overrides = {}) {
    return {
      ...this.attributes,
      ...overrides
    };
  }
}

module.exports = ApplicationFactory;
