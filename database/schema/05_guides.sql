-- ============================================================================
-- File: 05_guides.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Certified and local heritage tour guides linked to users and districts
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql, 03_districts.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS guides (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the guide profile',
    user_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Optional foreign key referencing users.id if the guide has a platform account',
    district_id BIGINT UNSIGNED NOT NULL COMMENT 'Primary operating district referencing districts.id',
    guide_name VARCHAR(150) NOT NULL COMMENT 'Public display name of the tour guide',
    bio TEXT NULL DEFAULT NULL COMMENT 'Professional biography, specialties, and heritage expertise',
    languages VARCHAR(255) NOT NULL COMMENT 'Comma-separated languages spoken (e.g., Bangla, English)',
    experience_years TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Total years of professional guiding experience',
    price_per_day DECIMAL(10, 2) NOT NULL DEFAULT 0.00 COMMENT 'Standard daily guiding fee in BDT',
    availability_status ENUM('available', 'busy', 'unavailable', 'on_leave') NOT NULL DEFAULT 'available' COMMENT 'Current booking availability status',
    contact_phone VARCHAR(20) NOT NULL COMMENT 'Primary contact phone number for bookings',
    contact_email VARCHAR(255) NULL DEFAULT NULL COMMENT 'Optional contact email address',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_guides_user_id (user_id),
    KEY idx_guides_availability_status (availability_status),
    KEY idx_guides_district_availability (district_id, availability_status),
    KEY idx_guides_price_per_day (price_per_day),
    FULLTEXT KEY ft_guides_search (guide_name, bio, languages),

    CONSTRAINT fk_guides_user_id
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT fk_guides_district_id
        FOREIGN KEY (district_id) REFERENCES districts (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_guides_name_not_empty CHECK (CHAR_LENGTH(TRIM(guide_name)) > 0),
    CONSTRAINT chk_guides_languages_not_empty CHECK (CHAR_LENGTH(TRIM(languages)) > 0),
    CONSTRAINT chk_guides_experience_years CHECK (experience_years <= 80),
    CONSTRAINT chk_guides_price_per_day CHECK (price_per_day >= 0.00),
    CONSTRAINT chk_guides_contact_phone_not_empty CHECK (CHAR_LENGTH(TRIM(contact_phone)) > 0),
    CONSTRAINT chk_guides_contact_email_format CHECK (contact_email IS NULL OR REGEXP_LIKE(contact_email, '^[^[:space:]@]+@[^[:space:]@]+\\.[^[:space:]@]+$'))
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Local and certified heritage tour guides across districts of Bangladesh';