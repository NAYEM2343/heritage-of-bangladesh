-- ============================================================================
-- File: 03_districts.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Administrative districts of Bangladesh linked to divisions
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 02_divisions.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS districts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the district',
    division_id BIGINT UNSIGNED NOT NULL COMMENT 'Foreign key referencing divisions.id',
    district_name VARCHAR(100) NOT NULL COMMENT 'Official district name in English',
    district_name_bn VARCHAR(100) NOT NULL COMMENT 'Official district name in Bangla',
    slug VARCHAR(120) NOT NULL COMMENT 'URL-friendly unique identifier',
    latitude DECIMAL(10, 8) NULL DEFAULT NULL COMMENT 'Geographic latitude in decimal degrees',
    longitude DECIMAL(11, 8) NULL DEFAULT NULL COMMENT 'Geographic longitude in decimal degrees',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_districts_name (district_name),
    UNIQUE KEY uq_districts_name_bn (district_name_bn),
    UNIQUE KEY uq_districts_slug (slug),
    KEY idx_districts_division_id (division_id),
    KEY idx_districts_coordinates (latitude, longitude),

    CONSTRAINT fk_districts_division_id
        FOREIGN KEY (division_id) REFERENCES divisions (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_districts_name_not_empty CHECK (CHAR_LENGTH(TRIM(district_name)) > 0),
    CONSTRAINT chk_districts_name_bn_not_empty CHECK (CHAR_LENGTH(TRIM(district_name_bn)) > 0),
    CONSTRAINT chk_districts_slug_format CHECK (REGEXP_LIKE(slug, '^[a-z0-9]+(-[a-z0-9]+)*$', 'c')),
    CONSTRAINT chk_districts_latitude CHECK (latitude IS NULL OR (latitude >= -90.00000000 AND latitude <= 90.00000000)),
    CONSTRAINT chk_districts_longitude CHECK (longitude IS NULL OR (longitude >= -180.00000000 AND longitude <= 180.00000000))
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Administrative districts of Bangladesh belonging to divisions';