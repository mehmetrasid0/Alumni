-- ============================================================================
-- Migration: 005_student_role_and_academics.sql
-- Description: * users.role accepts 'student'
--              * alumni_profiles.open_to_questions (graduate agrees to be asked)
--              * academics (YBS department staff shown on /academics)
-- Specification Reference: DDD.md (Sections 5.1, 5.2, 5.7)
-- Target Database Engine: PostgreSQL 15+
-- Idempotent: safe to run on a database that already has these objects.
-- ============================================================================

BEGIN;

ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_users_role;
ALTER TABLE users ADD CONSTRAINT chk_users_role CHECK (role IN ('student', 'alumni', 'coordinator', 'admin'));

ALTER TABLE alumni_profiles ADD COLUMN IF NOT EXISTS open_to_questions BOOLEAN NOT NULL DEFAULT FALSE;
COMMENT ON COLUMN alumni_profiles.open_to_questions IS 'Graduate agreed that students may write to them.';

CREATE TABLE IF NOT EXISTS academics (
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
COMMENT ON TABLE academics IS 'YBS department academic staff. Source: mis-iktisat.istanbul.edu.tr, read on 2026-12-17.';

DROP TRIGGER IF EXISTS trigger_academics_updated_at ON academics;
CREATE TRIGGER trigger_academics_updated_at BEFORE UPDATE ON academics
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Staff list:  https://mis-iktisat.istanbul.edu.tr/tr/akademikkadro
-- Projects:    https://mis-iktisat.istanbul.edu.tr/tr/content/akademik/
INSERT INTO academics (sort_order, full_name, title, duty, profile_url, projects) VALUES
(10, 'Rasim Özcan', 'Prof. Dr.', 'Bölüm Başkanı', 'https://profil.istanbul.edu.tr/tr/p/rasim.ozcan', '[]'),
(20, 'Emre Akadal', 'Doç. Dr.', 'Bölüm Başkan Yardımcısı', 'https://profil.istanbul.edu.tr/tr/p/emre.akadal', '[
  {"name":"Blokzincir ve Veri Bilimi Araştırma Projesi","support":"İstanbul Üniversitesi BAP","period":"2022-2023","role":"Yürütücü"}]'),
(30, 'Gökhan Övenç', 'Prof.', NULL, 'https://profil.istanbul.edu.tr/tr/p/gokhanovenc', '[
  {"name":"Circular Economy Innovative Initiative in Textiles for an Entrepreneurial Europe (CITE)","support":"EU EIT Horizon","period":"2022-2024","role":"Araştırmacı"},
  {"name":"Blokzincir ve Veri Bilimi Araştırma Projesi","support":"İstanbul Üniversitesi BAP","period":"2022-2023","role":"Araştırmacı"},
  {"name":"Building Virtual Learning Platform for Environmentally-Friendly Digital Transformation Management","support":"Erasmus+","period":"2021-2023","role":"Araştırmacı"},
  {"name":"İmalat Sanayiinde Faaliyet Gösteren KOBİ''lerin Verimlilik ve Dış Ticaret Performanslarının Analizi","support":"İstanbul Ticaret Odası","period":"2021-2022","role":"Araştırmacı"},
  {"name":"Construction, Economic Development and Planning Policies","support":"British Academy, Newton Fund","period":"2015-2017","role":"Araştırmacı"},
  {"name":"TRB2 Bölgesi Çağrı Merkezi Sektörü Analizi","support":"Doğu Anadolu Kalkınma Ajansı","period":"2014-2015","role":"Yürütücü"}]'),
(40, 'Elif Kartal', 'Doç. Dr.', NULL, 'https://profil.istanbul.edu.tr/tr/p/elifk', '[
  {"name":"k-En Yakın Komşu Sınıflandırıcısı ile p-Adik Metriğin Kullanımı","support":"TÜBİTAK 1002","period":"2023-2024","role":"Yürütücü"},
  {"name":"Blokzincir ve Veri Bilimi Araştırma Projesi","support":"İstanbul Üniversitesi BAP","period":"2022-2023","role":"Araştırmacı"},
  {"name":"Ameliyat Sonrası Hastanın Yoğun Bakım Gereksiniminin Belirlenmesinde Karar Destek Sistemi Geliştirilmesi","support":"TÜBİTAK 1002","period":"2019-2021","role":"Araştırmacı"},
  {"name":"Metin Madenciliği ile Türkçe Bir Dergi Öneri Sisteminin Geliştirilmesi","support":"İstanbul Üniversitesi BAP","period":"2018","role":"Araştırmacı"},
  {"name":"Ameliyat Sonrası Kronik Ağrının Öngörülmesi İçin Karar Destek Sistemi Geliştirilmesi","support":"İstanbul Üniversitesi BAP","period":"2017","role":"Araştırmacı"},
  {"name":"Üstün Zekalı Öğrencilerin Tanılamaya Yönlendirilmesine Yönelik Bir Yetenek Sihirbazının Geliştirilmesi","support":"İstanbul Üniversitesi BAP","period":"2016-2017","role":"Yürütücü"},
  {"name":"Sınıflandırmaya Dayalı Makine Öğrenmesi Teknikleri ve Bir Uygulama","support":"İstanbul Üniversitesi BAP","period":"2014-2015","role":"Yürütücü"}]'),
(50, 'Zeki Özen', 'Doç. Dr.', NULL, 'https://profil.istanbul.edu.tr/tr/p/zekiozen', '[
  {"name":"k-En Yakın Komşu Sınıflandırıcısı ile p-Adik Metriğin Kullanımı","support":"TÜBİTAK 1002","period":"2023-2024","role":"Araştırmacı"},
  {"name":"Blokzincir ve Veri Bilimi Araştırma Projesi","support":"İstanbul Üniversitesi BAP","period":"2022-2023","role":"Araştırmacı"},
  {"name":"Ameliyat Sonrası Hastanın Yoğun Bakım Gereksiniminin Belirlenmesinde Karar Destek Sistemi Geliştirilmesi","support":"TÜBİTAK 1002","period":"2019-2021","role":"Araştırmacı"},
  {"name":"Metin Madenciliği ile Türkçe Bir Dergi Öneri Sisteminin Geliştirilmesi","support":"İstanbul Üniversitesi BAP","period":"2018","role":"Yürütücü"},
  {"name":"Ameliyat Sonrası Kronik Ağrının Öngörülmesi İçin Karar Destek Sistemi Geliştirilmesi","support":"İstanbul Üniversitesi BAP","period":"2017","role":"Araştırmacı"},
  {"name":"Üstün Zekalı Öğrencilerin Tanılamaya Yönlendirilmesine Yönelik Bir Yetenek Sihirbazının Geliştirilmesi","support":"İstanbul Üniversitesi BAP","period":"2016-2017","role":"Araştırmacı"}]'),
(60, 'Waqar Badshah', 'Dr. Öğr. Üyesi', NULL, 'https://profil.istanbul.edu.tr/tr/p/waqar.badshah', '[]'),
(70, 'Mehmet Selim Derindere', 'Arş. Gör. Dr.', NULL, 'https://profil.istanbul.edu.tr/tr/p/mehmetderindere', '[]'),
(80, 'Serra Çelik', 'Arş. Gör. Dr.', NULL, 'https://profil.istanbul.edu.tr/tr/p/serra.celik', '[]'),
(90, 'İdris Alkış', 'Arş. Gör.', NULL, 'https://profil.istanbul.edu.tr/tr/p/idris.alkis', '[]'),
(100, 'Mücahit Söylemez', 'Arş. Gör.', NULL, 'https://profil.istanbul.edu.tr/tr/p/mucahit.soylemez', '[]')
ON CONFLICT (full_name) DO NOTHING;

INSERT INTO schema_migrations (version, name, applied_at)
VALUES ('005', '005_student_role_and_academics.sql', CURRENT_TIMESTAMP)
ON CONFLICT (version) DO NOTHING;

COMMIT;

-- ============================================================================
-- DOWN MIGRATION (Rollback / Revert)
-- ============================================================================
/*
BEGIN;
DROP TABLE IF EXISTS academics;
ALTER TABLE alumni_profiles DROP COLUMN IF EXISTS open_to_questions;
UPDATE users SET role = 'alumni' WHERE role = 'student';
ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_users_role;
ALTER TABLE users ADD CONSTRAINT chk_users_role CHECK (role IN ('alumni', 'admin', 'coordinator'));
DELETE FROM schema_migrations WHERE version = '005';
COMMIT;
*/
