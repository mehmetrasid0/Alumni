-- ============================================================================
-- ALUMNI TRACKER — POSTGRESQL INITIALIZATION & SCHEMA DDL (DDD SPECIFICATION)
-- Database Engine: PostgreSQL 15+
-- Author: Mehmet Raşid Ünlüel (Istanbul University - YBS, 3rd Year)
-- Project: Alumni Tracker (Web Programming Course - 2026)
-- Specification Reference: DDD.md
-- ============================================================================

-- 1. Ensure required cryptographic extension is loaded for UUID & bcrypt
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Drop existing tables in reverse dependency order (Clean setup)
DROP TABLE IF EXISTS schema_migrations CASCADE;
DROP TABLE IF EXISTS academics CASCADE;
DROP TABLE IF EXISTS email_verifications CASCADE;
DROP TABLE IF EXISTS applications CASCADE;
DROP TABLE IF EXISTS job_postings CASCADE;
DROP TABLE IF EXISTS announcements CASCADE;
DROP TABLE IF EXISTS alumni_profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- 3. TABLE: users
-- Manages authentication principals, roles, and lifecycle timestamps.
-- ============================================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'alumni',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Table Constraints
    CONSTRAINT chk_users_role CHECK (role IN ('student', 'alumni', 'coordinator', 'admin')),
    CONSTRAINT chk_users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Case-insensitive unique index on email
CREATE UNIQUE INDEX idx_users_email_lower ON users (LOWER(email));

-- ============================================================================
-- 4. TABLE: alumni_profiles
-- Stores graduate academic credentials, employment details, and skills.
-- ============================================================================
CREATE TABLE alumni_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    student_id VARCHAR(50),
    full_name VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    graduation_year INTEGER NOT NULL,
    degree VARCHAR(50) DEFAULT 'Bachelor',
    current_company VARCHAR(150),
    job_title VARCHAR(100),
    city VARCHAR(100),
    country VARCHAR(100) DEFAULT 'Turkey',
    linkedin_url VARCHAR(255),
    phone VARCHAR(50),
    bio TEXT,
    skills JSONB NOT NULL DEFAULT '[]'::jsonb,
    avatar_url VARCHAR(500),
    open_to_questions BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Foreign Key Constraint (1:1 with Cascade Delete)
    CONSTRAINT fk_alumni_user FOREIGN KEY (user_id) 
        REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_alumni_user_id UNIQUE (user_id),
    CONSTRAINT uq_alumni_student_id UNIQUE (student_id),

    -- Value Check Constraints
    CONSTRAINT chk_alumni_graduation_year CHECK (graduation_year BETWEEN 1950 AND 2100),
    CONSTRAINT chk_alumni_degree CHECK (degree IN ('Bachelor', 'Master', 'PhD', 'Associate')),
    CONSTRAINT chk_alumni_skills_array CHECK (jsonb_typeof(skills) = 'array')
);

-- ============================================================================
-- TABLE: email_verifications
-- Single-use 6-digit codes for signup and password reset.
-- ============================================================================
CREATE TABLE email_verifications (
    email VARCHAR(255) PRIMARY KEY,
    code VARCHAR(6) NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- TABLE: academics
-- YBS department staff shown on /academics. Rows come from migration 005.
-- ============================================================================
CREATE TABLE academics (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    title VARCHAR(60) NOT NULL,
    duty VARCHAR(120),
    profile_url VARCHAR(255),
    projects JSONB NOT NULL DEFAULT '[]'::jsonb,
    sort_order INTEGER NOT NULL DEFAULT 100,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_academics_full_name UNIQUE (full_name),
    CONSTRAINT chk_academics_projects_array CHECK (jsonb_typeof(projects) = 'array'),
    CONSTRAINT chk_academics_profile_url CHECK (profile_url IS NULL OR profile_url ~* '^https?://')
);

-- ============================================================================
-- 5. TABLE: announcements
-- Holds institutional bulletins, career notices, and academic events.
-- ============================================================================
CREATE TABLE announcements (
    id SERIAL PRIMARY KEY,
    author_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'General',
    priority VARCHAR(20) NOT NULL DEFAULT 'medium',
    status VARCHAR(20) NOT NULL DEFAULT 'published',
    target_audience VARCHAR(100) NOT NULL DEFAULT 'All Alumni',
    pinned BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Foreign Key Constraint
    CONSTRAINT fk_announcements_author FOREIGN KEY (author_id)
        REFERENCES users (id) ON DELETE RESTRICT,

    -- Workflow Check Constraints
    CONSTRAINT chk_announcements_category CHECK (category IN ('Career', 'Event', 'Academic', 'General', 'Networking')),
    CONSTRAINT chk_announcements_priority CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    CONSTRAINT chk_announcements_status CHECK (status IN ('draft', 'published', 'archived')),
    CONSTRAINT chk_announcements_title_length CHECK (char_length(TRIM(title)) >= 3)
);

-- ============================================================================
-- 6. TABLE: job_postings
-- Stores career opportunities, internship openings, and alumni job postings.
-- ============================================================================
CREATE TABLE job_postings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(120) NOT NULL,
    company_name VARCHAR(150) NOT NULL,
    department VARCHAR(100),
    location VARCHAR(100),
    employment_type VARCHAR(50) NOT NULL DEFAULT 'Full-time',
    work_mode VARCHAR(50) NOT NULL DEFAULT 'Hybrid',
    experience_level VARCHAR(50) NOT NULL DEFAULT 'Mid-Level',
    salary_range VARCHAR(100),
    min_wage_multiplier NUMERIC(4,2),
    process_duration VARCHAR(100),
    description TEXT,
    requirements TEXT,
    skills JSONB NOT NULL DEFAULT '[]'::jsonb,
    application_url VARCHAR(255),
    contact_email VARCHAR(255),
    deadline DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    views_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Value Check Constraints
    CONSTRAINT chk_job_postings_employment_type CHECK (employment_type IN ('Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance')),
    CONSTRAINT chk_job_postings_work_mode CHECK (work_mode IN ('On-site', 'Hybrid', 'Remote')),
    CONSTRAINT chk_job_postings_experience_level CHECK (experience_level IN ('Entry-Level', 'Mid-Level', 'Senior', 'Lead', 'Executive', 'Internship')),
    CONSTRAINT chk_job_postings_status CHECK (status IN ('draft', 'active', 'closed', 'archived')),
    CONSTRAINT chk_job_postings_skills_array CHECK (jsonb_typeof(skills) = 'array'),
    CONSTRAINT chk_job_postings_title_length CHECK (char_length(TRIM(title)) >= 3 AND char_length(title) <= 120),
    CONSTRAINT chk_job_postings_company_length CHECK (char_length(TRIM(company_name)) >= 2),
    CONSTRAINT chk_job_postings_min_wage_multiplier CHECK (min_wage_multiplier IS NULL OR min_wage_multiplier > 0),
    CONSTRAINT chk_job_postings_views_positive CHECK (views_count >= 0)
);

-- ============================================================================
-- 7. TABLE: applications
-- Stores alumni applications submitted to published career opportunities.
-- ============================================================================
CREATE TABLE applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL,
    applicant_id UUID NOT NULL,
    resume_url VARCHAR(255),
    cover_letter TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'submitted',
    notes TEXT,
    applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Foreign Key Constraints
    CONSTRAINT fk_applications_job FOREIGN KEY (job_id)
        REFERENCES job_postings (id) ON DELETE CASCADE,
    CONSTRAINT fk_applications_applicant FOREIGN KEY (applicant_id)
        REFERENCES users (id) ON DELETE CASCADE,

    -- Singularity Invariant: One application per user per job vacancy
    CONSTRAINT uq_applications_job_applicant UNIQUE (job_id, applicant_id),

    -- Workflow Check Constraints
    CONSTRAINT chk_applications_status CHECK (status IN (
        'submitted', 'under_review', 'shortlisted', 
        'interview_scheduled', 'rejected', 'accepted', 'withdrawn'
    ))
);

-- ============================================================================
-- 8. PERFORMANCE & FULL-TEXT SEARCH INDEXES
-- ============================================================================

-- Foreign Key Fast Joins
CREATE INDEX idx_alumni_profiles_user_id ON alumni_profiles (user_id);
CREATE INDEX idx_announcements_author_id ON announcements (author_id);
CREATE INDEX idx_applications_job_id ON applications (job_id);
CREATE INDEX idx_applications_applicant_id ON applications (applicant_id);

-- Compound Index for Directory Filtering (Department + Graduation Year)
CREATE INDEX idx_alumni_dept_grad_year ON alumni_profiles (department, graduation_year);

-- GIN (Generalized Inverted Index) for JSONB Skills Array Containment
CREATE INDEX idx_alumni_skills_gin ON alumni_profiles USING GIN (skills);

-- Full-Text Search (FTS) Index across Name, Role, Company, and Bio
CREATE INDEX idx_alumni_fts ON alumni_profiles USING GIN (
    to_tsvector('simple', COALESCE(full_name, '') || ' ' || 
                          COALESCE(job_title, '') || ' ' || 
                          COALESCE(current_company, '') || ' ' || 
                          COALESCE(bio, ''))
);

-- Announcement Feed Sorting Index (Pinned first, then newest published)
CREATE INDEX idx_announcements_feed_order ON announcements (pinned DESC, created_at DESC)
    WHERE status = 'published';

-- Job Postings Active Feed Index (Newest active jobs first)
CREATE INDEX idx_job_postings_feed_order ON job_postings (status, created_at DESC)
    WHERE status = 'active';
CREATE INDEX idx_job_postings_filter ON job_postings (work_mode, employment_type);
CREATE INDEX idx_job_postings_skills_gin ON job_postings USING GIN (skills);
CREATE INDEX idx_job_postings_fts ON job_postings USING GIN (
    to_tsvector('simple', COALESCE(title, '') || ' ' || 
                          COALESCE(company_name, '') || ' ' || 
                          COALESCE(location, '') || ' ' || 
                          COALESCE(description, ''))
);

-- Applications Workflow & Timeline Indexes
CREATE INDEX idx_applications_status ON applications (status);
CREATE INDEX idx_applications_job_status ON applications (job_id, status);
CREATE INDEX idx_applications_applied_at ON applications (applied_at DESC);

-- ============================================================================
-- 8. AUTO-UPDATING TIMESTAMP TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_alumni_profiles_updated_at
BEFORE UPDATE ON alumni_profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_announcements_updated_at
BEFORE UPDATE ON announcements
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_job_postings_updated_at
BEFORE UPDATE ON job_postings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_applications_updated_at
BEFORE UPDATE ON applications
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 9. INITIAL SEED DATA POPULATION
-- Populates Admin user, all existing alumni members, and institutional bulletins.
-- Passwords are cryptographically salted & hashed using bcrypt work factor 10.
-- ============================================================================

-- A. Insert System Administrator / Coordinator
WITH new_admin AS (
    INSERT INTO users (email, password_hash, role)
    VALUES (
        'admin@alumni.edu',
        crypt('AdminPassword2026!', gen_salt('bf', 10)),
        'admin'
    )
    RETURNING id
)
INSERT INTO alumni_profiles (
    user_id, student_id, full_name, department, graduation_year, degree,
    current_company, job_title, city, country, linkedin_url, phone, bio, skills
)
SELECT 
    id, '1306000001', 'Mezun Ofisi', 'Information Systems (YBS)', 2015, 'Master',
    'Istanbul University', 'Mezun ilişkileri', 'Istanbul', 'Turkey',
    'https://linkedin.com/in/istanbul-alumni', '+90 212 440 00 00',
    'Mezunlarla ilişkileri yürüten ofis hesabı.',
    '["Institutional Governance", "Event Management", "Academic Relations"]'::jsonb
FROM new_admin;

-- B. Insert Alumni 1: Ahmet Yılmaz (Google - Software Engineer)
WITH new_user AS (
    INSERT INTO users (email, password_hash, role)
    VALUES ('ahmet@alumni.edu', crypt('AlumniPass123!', gen_salt('bf', 10)), 'alumni')
    RETURNING id
)
INSERT INTO alumni_profiles (
    user_id, student_id, full_name, department, graduation_year, degree,
    current_company, job_title, city, country, linkedin_url, phone, bio, skills
)
SELECT 
    id, '1306160001', 'Ahmet Yılmaz', 'Computer Engineering', 2020, 'Bachelor',
    'Google', 'Software Engineer', 'Istanbul', 'Turkey',
    'https://linkedin.com/in/ahmetyilmaz', '+90 532 100 20 01',
    'Arka uç geliştiriyorum, çoğunlukla Go ile dağıtık sistemler.',
    '["Go", "Kubernetes", "Distributed Systems", "Cloud Architecture", "Docker"]'::jsonb
FROM new_user;

-- C. Insert Alumni 2: Elif Demir (Microsoft - Product Manager)
WITH new_user AS (
    INSERT INTO users (email, password_hash, role)
    VALUES ('elif@alumni.edu', crypt('AlumniPass123!', gen_salt('bf', 10)), 'alumni')
    RETURNING id
)
INSERT INTO alumni_profiles (
    user_id, student_id, full_name, department, graduation_year, degree,
    current_company, job_title, city, country, linkedin_url, phone, bio, skills
)
SELECT 
    id, '1306160002', 'Elif Demir', 'Electrical & Electronics', 2019, 'Bachelor',
    'Microsoft', 'Product Manager', 'Dublin', 'Ireland',
    'https://linkedin.com/in/elifdemir', '+353 1 200 30 02',
    'Bulut ürünlerinden sorumlu bir ürün ekibini yönetiyorum.',
    '["Product Strategy", "Agile", "Scrum", "Cloud Solutions", "User Research"]'::jsonb
FROM new_user;

-- D. Insert Alumni 3: Mehmet Kaya (Amazon - Data Analyst)
WITH new_user AS (
    INSERT INTO users (email, password_hash, role)
    VALUES ('mehmet@alumni.edu', crypt('AlumniPass123!', gen_salt('bf', 10)), 'alumni')
    RETURNING id
)
INSERT INTO alumni_profiles (
    user_id, student_id, full_name, department, graduation_year, degree,
    current_company, job_title, city, country, linkedin_url, phone, bio, skills
)
SELECT 
    id, '1306160003', 'Mehmet Kaya', 'Industrial Engineering', 2021, 'Bachelor',
    'Amazon', 'Data Analyst', 'Berlin', 'Germany',
    'https://linkedin.com/in/mehmetkaya', '+49 30 300 40 03',
    'Lojistik verisiyle çalışıyorum: raporlama ve tahmin modelleri.',
    '["SQL", "Python", "Tableau", "Data Pipelines", "Power BI"]'::jsonb
FROM new_user;

-- E. Insert Alumni 4: Zeynep Çelik (Meta - Frontend Developer)
WITH new_user AS (
    INSERT INTO users (email, password_hash, role)
    VALUES ('zeynep@alumni.edu', crypt('AlumniPass123!', gen_salt('bf', 10)), 'alumni')
    RETURNING id
)
INSERT INTO alumni_profiles (
    user_id, student_id, full_name, department, graduation_year, degree,
    current_company, job_title, city, country, linkedin_url, phone, bio, skills
)
SELECT 
    id, '1306160004', 'Zeynep Çelik', 'Computer Engineering', 2018, 'Master',
    'Meta', 'Frontend Developer', 'London', 'United Kingdom',
    'https://linkedin.com/in/zeynepcelik', '+44 20 400 50 04',
    'React ile arayüz ve tasarım sistemi geliştiriyorum.',
    '["React", "TypeScript", "Next.js", "Web Performance", "GraphQL"]'::jsonb
FROM new_user;

-- F. Insert Alumni 5: Can Öztürk (Apple - iOS Developer)
WITH new_user AS (
    INSERT INTO users (email, password_hash, role)
    VALUES ('can@alumni.edu', crypt('AlumniPass123!', gen_salt('bf', 10)), 'alumni')
    RETURNING id
)
INSERT INTO alumni_profiles (
    user_id, student_id, full_name, department, graduation_year, degree,
    current_company, job_title, city, country, linkedin_url, phone, bio, skills
)
SELECT 
    id, '1306160005', 'Can Öztürk', 'Software Engineering', 2022, 'Bachelor',
    'Apple', 'iOS Developer', 'Cupertino', 'United States',
    'https://linkedin.com/in/canozturk', '+1 408 500 60 05',
    'SwiftUI ile iOS uygulamaları geliştiriyorum.',
    '["Swift", "SwiftUI", "Combine", "iOS SDK", "CoreData"]'::jsonb
FROM new_user;

-- G. Insert Alumni 6: Öfe Emor Demiröz (Ay Yapım - Cast Manager)
WITH new_user AS (
    INSERT INTO users (email, password_hash, role)
    VALUES ('ofe@alumni.edu', crypt('AlumniPass123!', gen_salt('bf', 10)), 'alumni')
    RETURNING id
)
INSERT INTO alumni_profiles (
    user_id, student_id, full_name, department, graduation_year, degree,
    current_company, job_title, city, country, linkedin_url, phone, bio, skills
)
SELECT 
    id, '1306160006', 'Öfe Emor Demiröz', 'Information Systems (YBS)', 2023, 'Bachelor',
    'Ay Yapım', 'Cast Manager', 'Istanbul', 'Turkey',
    'https://linkedin.com/in/ofedemiroz', '+90 533 600 70 06',
    'Dizi ve film projelerinde oyuncu seçimini yürütüyorum.',
    '["Talent Management", "Media Production", "Digital Marketing", "CRM Systems"]'::jsonb
FROM new_user;

-- ============================================================================
-- 9. SEED ANNOUNCEMENTS
-- Authored by the Admin user in the system
-- ============================================================================
INSERT INTO announcements (
    author_id, title, content, category, priority, status, target_audience, pinned, created_at
)
SELECT 
    u.id,
    'YBS mezunlar buluşması 2026',
    'Bu yılki mezunlar buluşması Beyazıt Kampüsü’nde. Konuşmalar, akşam yemeği ve kampüs turu var. Eski sıra arkadaşını da getir.',
    'Event', 'high', 'published', 'Bütün mezunlar ve akademisyenler', TRUE,
    '2026-09-15 09:00:00+03'
FROM users u WHERE u.email = 'admin@alumni.edu';

INSERT INTO announcements (
    author_id, title, content, category, priority, status, target_audience, pinned, created_at
)
SELECT 
    u.id,
    'Teknoloji kariyer günü',
    'Teknoloji şirketlerinde çalışan mezunlar stantlarda olacak, staj ve ilk iş sorularını yanıtlayacak. Katılmak için önceden kayıt gerekiyor.',
    'Career', 'urgent', 'published', 'Mezunlar ve son sınıf öğrencileri', TRUE,
    '2026-09-20 11:30:00+03'
FROM users u WHERE u.email = 'admin@alumni.edu';

INSERT INTO announcements (
    author_id, title, content, category, priority, status, target_audience, pinned, created_at
)
SELECT 
    u.id,
    'Konuk ders: Yapay zekâ ve kurumsal mimari',
    'Bir mezunumuz, kurumlarda yapay zekâ projelerinin nasıl yürüdüğünü kendi örnekleriyle anlatacak.',
    'Academic', 'medium', 'published', 'Management Information Systems (YBS)', FALSE,
    '2026-09-28 14:15:00+03'
FROM users u WHERE u.email = 'admin@alumni.edu';

INSERT INTO announcements (
    author_id, title, content, category, priority, status, target_audience, pinned, created_at
)
SELECT 
    u.id,
    'Güz dönemi mentorluk başvuruları açıldı',
    '3. ve 4. sınıf öğrencilerine iş hayatına geçişte yol gösterecek mezunlar arıyoruz. Ayda bir saat ayırman yeterli.',
    'Networking', 'high', 'published', 'En az 2 yıl deneyimli mezunlar', FALSE,
    '2026-10-01 08:45:00+03'
FROM users u WHERE u.email = 'admin@alumni.edu';

INSERT INTO announcements (
    author_id, title, content, category, priority, status, target_audience, pinned, created_at
)
SELECT 
    u.id,
    'Ders programı için mezun anketi',
    'Bölümde hangi dersler işine yaradı, hangisi eksikti? Yanıtların ders programı güncellenirken kullanılacak.',
    'General', 'low', 'draft', 'Bütün mezunlar', FALSE,
    '2026-10-05 16:20:00+03'
FROM users u WHERE u.email = 'admin@alumni.edu';

-- ============================================================================
-- 11. SEED JOB POSTINGS
-- Seeded tech & corporate positions posted by verified alumni and admin
-- ============================================================================
INSERT INTO job_postings (
    title, company_name, department, location, employment_type, work_mode,
    experience_level, salary_range, description, requirements, skills,
    application_url, contact_email, deadline, status, views_count
) VALUES (
    'Kıdemli Bulut Sistemleri Mühendisi',
    'Google',
    'Computer Engineering',
    'Istanbul, Turkey',
    'Full-time',
    'Hybrid',
    'Senior',
    '₺140,000 - ₺180,000 / ay',
    'Bulut altyapı ekibinde dağıtık depolama servislerini tasarlayıp geliştireceksin. Tasarım toplantılarını yürütecek, gecikmeye duyarlı servisleri iyileştirecek ve ekipteki yeni mühendislere yol göstereceksin.',
    'Bilgisayar mühendisliği ya da yakın bir alandan mezuniyet. Dağıtık sistemlerde (Go ya da C++), Kubernetes ve gRPC ile en az 5 yıl deneyim.',
    '["Go", "Kubernetes", "Distributed Systems", "Cloud Architecture", "Docker", "gRPC"]'::jsonb,
    'https://careers.google.com/jobs/results/senior-cloud-engineer-istanbul',
    'ahmet.careers@google.com',
    CURRENT_DATE + 45,
    'active',
    142
);

INSERT INTO job_postings (
    title, company_name, department, location, employment_type, work_mode,
    experience_level, salary_range, description, requirements, skills,
    application_url, contact_email, deadline, status, views_count
) VALUES (
    'Ürün Operasyonları Yöneticisi',
    'Microsoft',
    'Electrical & Electronics',
    'Dublin, Ireland',
    'Full-time',
    'Remote',
    'Mid-Level',
    '€85,000 - €105,000 / yıl',
    'Kurumsal bulut müşterileri için ürün çıkışlarını ve yol haritasını yöneteceksin. Mühendislik, tasarım ve pazarlama ekipleri arasındaki işi düzenleyeceksin.',
    'Kurumsal yazılımda en az 3 yıl ürün yönetimi deneyimi. Kullanıcı görüşmesi yapmış, ürün verisini yorumlayabilen biri.',
    '["Product Strategy", "Agile", "Scrum", "Cloud Solutions", "User Research", "Data Analytics"]'::jsonb,
    'https://careers.microsoft.com/jobs/product-manager-dublin',
    'elif.demir@microsoft.com',
    CURRENT_DATE + 60,
    'active',
    89
);

INSERT INTO job_postings (
    title, company_name, department, location, employment_type, work_mode,
    experience_level, salary_range, description, requirements, skills,
    application_url, contact_email, deadline, status, views_count
) VALUES (
    'Lojistik Veri Analisti',
    'Amazon',
    'Industrial Engineering',
    'Berlin, Germany',
    'Full-time',
    'On-site',
    'Mid-Level',
    '€65,000 - €80,000 / yıl',
    'Avrupa dağıtım ağının verisini inceleyecek, rota tahmin modelleri kuracak ve günlük raporları SQL, Python ve Tableau ile otomatik hâle getireceksin.',
    'Endüstri mühendisliği, YBS ya da istatistik mezuniyeti. İyi SQL, Python (Pandas, NumPy) ve raporlama aracı deneyimi.',
    '["SQL", "Python", "Tableau", "Data Pipelines", "Power BI", "Operations Research"]'::jsonb,
    'https://amazon.jobs/en/jobs/data-analyst-berlin',
    'mehmet.kaya@amazon.de',
    CURRENT_DATE + 30,
    'active',
    64
);

INSERT INTO job_postings (
    title, company_name, department, location, employment_type, work_mode,
    experience_level, salary_range, description, requirements, skills,
    application_url, contact_email, deadline, status, views_count
) VALUES (
    'Web Geliştirici (yeni mezun)',
    'Avcılar Teknokent girişimi',
    'Information Systems (YBS)',
    'Istanbul, Turkey',
    'Full-time',
    'Hybrid',
    'Entry-Level',
    '₺45,000 - ₺60,000 / ay',
    'Teknokentteki küçük bir ekipte Node.js, Express ve PostgreSQL ile web uygulamaları geliştireceksin. İlk işin olabilir, ekipte sana yol gösterecek biri var.',
    'YBS ya da bilgisayar mühendisliği mezuniyeti. JavaScript, ilişkisel veritabanı, REST API ve Git bilgisi.',
    '["Node.js", "Express", "PostgreSQL", "JavaScript", "REST APIs", "Docker"]'::jsonb,
    'https://istanbul.edu.tr/technopark/careers/junior-dev',
    'careers@alumni.edu',
    CURRENT_DATE + 40,
    'active',
    210
);

-- ============================================================================
-- E. Insert Seed Applications (Connecting Alumni Applicants to Postings)
-- ============================================================================
-- Application 1: Zeynep Çelik applying to Kıdemli Bulut Sistemleri Mühendisi at Google
INSERT INTO applications (
    job_id, applicant_id, resume_url, cover_letter, status, notes
)
SELECT 
    j.id,
    u.id,
    'https://storage.alumni.edu/resumes/zeynep-celik-cv.pdf',
    'Merhaba, dağıtık sistemlerde çalışıyorum ve bu pozisyonla ilgileniyorum.',
    'shortlisted',
    'Dağıtık sistem bilgisi güçlü.'
FROM job_postings j, users u
WHERE j.title = 'Kıdemli Bulut Sistemleri Mühendisi' AND u.email = 'zeynep@alumni.edu';

-- Application 2: Mehmet Kaya applying to Product Operations Manager at Microsoft
INSERT INTO applications (
    job_id, applicant_id, resume_url, cover_letter, status, notes
)
SELECT 
    j.id,
    u.id,
    'https://storage.alumni.edu/resumes/mehmet-kaya-cv.pdf',
    'Merhaba, veri analizi ve ürün operasyonu tarafında deneyimim var. Görüşmek isterim.',
    'under_review',
    'Portfolyosu inceleniyor.'
FROM job_postings j, users u
WHERE j.title = 'Ürün Operasyonları Yöneticisi' AND u.email = 'mehmet@alumni.edu';

-- Application 3: Can Öztürk applying to Junior Full-Stack Web Developer at Technopark
INSERT INTO applications (
    job_id, applicant_id, resume_url, cover_letter, status, notes
)
SELECT 
    j.id,
    u.id,
    'https://storage.alumni.edu/resumes/can-ozturk-cv.pdf',
    'Merhaba, 2022 mezunuyum ve Node.js ile web geliştiriyorum. Ekibinize katılmak isterim.',
    'submitted',
    'Başvuru alındı.'
FROM job_postings j, users u
WHERE j.title = 'Web Geliştirici (yeni mezun)' AND u.email = 'can@alumni.edu';

