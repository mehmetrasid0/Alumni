-- ============================================================================
-- Migration: 004_add_avatar_url_and_email_verifications.sql
-- Description: Make two runtime-created schema objects part of the migration
--              chain so a fresh database (e.g. a new production deploy) works:
--              * alumni_profiles.avatar_url  (read by User model on every
--                login/registration; was only added lazily by
--                ApiIntegrationController / oauthService)
--              * email_verifications         (OTP store; was only created
--                lazily by verificationService)
-- Specification Reference: DDD.md (Sections 5.2, 5.6)
-- Target Database Engine: PostgreSQL 15+
-- Idempotent: safe on databases where the runtime code already created them.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(100) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 1. Profile avatar (Cloudinary face-crop URL or OAuth provider avatar)
ALTER TABLE alumni_profiles ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500);
COMMENT ON COLUMN alumni_profiles.avatar_url IS 'Profile photo URL (Cloudinary upload or Google/GitHub OAuth avatar).';

-- 2. Single-use 6-digit OTP codes for registration and password reset
--    Key is the email for registration, or "<purpose>:<email>" otherwise.
CREATE TABLE IF NOT EXISTS email_verifications (
    email VARCHAR(255) PRIMARY KEY,
    code VARCHAR(6) NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
COMMENT ON TABLE email_verifications IS 'Single-use, 10-minute, 6-digit OTP codes for signup and password reset.';

INSERT INTO schema_migrations (version, name, applied_at)
VALUES ('004', '004_add_avatar_url_and_email_verifications.sql', CURRENT_TIMESTAMP)
ON CONFLICT (version) DO NOTHING;

COMMIT;

-- ============================================================================
-- DOWN MIGRATION (Rollback / Revert)
-- ============================================================================
/*
BEGIN;
DROP TABLE IF EXISTS email_verifications;
ALTER TABLE alumni_profiles DROP COLUMN IF EXISTS avatar_url;
DELETE FROM schema_migrations WHERE version = '004';
COMMIT;
*/
