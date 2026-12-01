-- ============================================================================
-- File: seed/09_admin_user.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Development-only demo administrator account seed
--
-- SECURITY WARNING (DEVELOPMENT USE ONLY):
--   1. The email and bcrypt password hash below are strictly placeholders
--      for local development and initial database seeding.
--   2. NEVER deploy this demo admin credential to staging or production.
--   3. Before first login, replace password_hash with a real hash generated
--      by your backend's bcrypt (cost >= 12) or Argon2id hasher, and rotate
--      the administrator email before production deployment.
--
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql
-- ============================================================================

INSERT INTO users (
    name,
    email,
    password_hash,
    phone,
    profile_image,
    role,
    account_status
) VALUES (
    'System Admin (Dev Only)',
    'admin@heritagebd.example.com',
    -- Placeholder 60-char $2b$12$ bcrypt hash for development seeding ONLY.
    -- Replace immediately with a real hash from your authentication service.
    '$2b$12$KIXQ8v9pW3zN7mR2tY5uOe8J6hL4cF1sD9aG0bV2xZ5qW7eR9tY1u',
    '+8801700000001',
    NULL,
    'admin',
    'active'
);