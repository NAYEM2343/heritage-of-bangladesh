-- ============================================================================
-- File: 01_users.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Core users table for authentication, authorization, and profiles
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the user',
    name VARCHAR(150) NOT NULL COMMENT 'Full display name of the user',
    email VARCHAR(255) NOT NULL COMMENT 'Unique email address used for login and notifications',
    password_hash VARCHAR(255) NOT NULL COMMENT 'Securely hashed password (e.g., bcrypt or Argon2)',
    phone VARCHAR(20) NULL DEFAULT NULL COMMENT 'Optional contact phone number',
    profile_image VARCHAR(500) NULL DEFAULT NULL COMMENT 'URL or storage path to the user profile image',
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user' COMMENT 'Access control role',
    account_status ENUM('active', 'inactive', 'suspended', 'pending_verification') NOT NULL DEFAULT 'active' COMMENT 'Current lifecycle status of the user account',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_phone (phone),
    KEY idx_users_account_status (account_status),
    KEY idx_users_role_status (role, account_status),
    KEY idx_users_created_at (created_at),

    CONSTRAINT chk_users_name_not_empty CHECK (CHAR_LENGTH(TRIM(name)) > 0),
    CONSTRAINT chk_users_email_format CHECK (REGEXP_LIKE(email, '^[^[:space:]@]+@[^[:space:]@]+\\.[^[:space:]@]+$')),
    CONSTRAINT chk_users_password_hash_not_empty CHECK (CHAR_LENGTH(TRIM(password_hash)) > 0)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Registered platform users and administrators';