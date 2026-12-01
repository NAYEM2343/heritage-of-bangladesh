-- ============================================================================
-- File: 02_divisions.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Administrative divisions of Bangladesh (bilingual EN/BN)
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- ============================================================================

CREATE TABLE IF NOT EXISTS divisions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the division',
    division_name VARCHAR(100) NOT NULL COMMENT 'Official division name in English',
    division_name_bn VARCHAR(100) NOT NULL COMMENT 'Official division name in Bangla',
    slug VARCHAR(120) NOT NULL COMMENT 'URL-friendly unique identifier',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_divisions_name (division_name),
    UNIQUE KEY uq_divisions_name_bn (division_name_bn),
    UNIQUE KEY uq_divisions_slug (slug),

    CONSTRAINT chk_divisions_name_not_empty CHECK (CHAR_LENGTH(TRIM(division_name)) > 0),
    CONSTRAINT chk_divisions_name_bn_not_empty CHECK (CHAR_LENGTH(TRIM(division_name_bn)) > 0),
    CONSTRAINT chk_divisions_slug_format CHECK (REGEXP_LIKE(slug, '^[a-z0-9]+(-[a-z0-9]+)*$', 'c'))
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Administrative divisions of Bangladesh';