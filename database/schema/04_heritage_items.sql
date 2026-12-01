-- ============================================================================
-- File: 04_heritage_items.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Core catalog of tangible and intangible heritage items across Bangladesh
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 03_districts.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS heritage_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the heritage item',
    district_id BIGINT UNSIGNED NOT NULL COMMENT 'Foreign key referencing districts.id',
    heritage_name VARCHAR(200) NOT NULL COMMENT 'Heritage item title in English',
    heritage_name_bn VARCHAR(200) NOT NULL COMMENT 'Heritage item title in Bangla',
    slug VARCHAR(220) NOT NULL COMMENT 'URL-friendly unique identifier',
    description TEXT NOT NULL COMMENT 'Overview and cultural significance of the heritage item',
    history LONGTEXT NULL DEFAULT NULL COMMENT 'Detailed historical background and timeline context',
    category ENUM(
        'archaeological_site',
        'historical_monument',
        'religious_heritage',
        'architectural_landmark',
        'natural_heritage',
        'cultural_tradition',
        'museum_archive',
        'folk_art_craft',
        'culinary_heritage',
        'other'
    ) NOT NULL COMMENT 'Classification category of the heritage item',
    location_address VARCHAR(500) NOT NULL COMMENT 'Physical address or location directions',
    latitude DECIMAL(10, 8) NULL DEFAULT NULL COMMENT 'Geographic latitude in decimal degrees',
    longitude DECIMAL(11, 8) NULL DEFAULT NULL COMMENT 'Geographic longitude in decimal degrees',
    entry_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00 COMMENT 'Standard visitor entry fee in BDT (0.00 if free)',
    opening_hours VARCHAR(255) NULL DEFAULT NULL COMMENT 'Operating days and visiting hours',
    image_url VARCHAR(500) NULL DEFAULT NULL COMMENT 'Primary cover image URL',
    is_featured TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Flag indicating featured placement (0 = No, 1 = Yes)',
    status ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'published' COMMENT 'Publication lifecycle status',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_heritage_items_slug (slug),
    KEY idx_heritage_items_category (category),
    KEY idx_heritage_items_district_category (district_id, category),
    KEY idx_heritage_items_featured_status (is_featured, status),
    KEY idx_heritage_items_coordinates (latitude, longitude),
    FULLTEXT KEY ft_heritage_items_search (heritage_name, heritage_name_bn, description),

    CONSTRAINT fk_heritage_items_district_id
        FOREIGN KEY (district_id) REFERENCES districts (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_heritage_items_name_not_empty CHECK (CHAR_LENGTH(TRIM(heritage_name)) > 0),
    CONSTRAINT chk_heritage_items_name_bn_not_empty CHECK (CHAR_LENGTH(TRIM(heritage_name_bn)) > 0),
    CONSTRAINT chk_heritage_items_slug_format CHECK (REGEXP_LIKE(slug, '^[a-z0-9]+(-[a-z0-9]+)*$', 'c')),
    CONSTRAINT chk_heritage_items_address_not_empty CHECK (CHAR_LENGTH(TRIM(location_address)) > 0),
    CONSTRAINT chk_heritage_items_latitude CHECK (latitude IS NULL OR (latitude >= -90.00000000 AND latitude <= 90.00000000)),
    CONSTRAINT chk_heritage_items_longitude CHECK (longitude IS NULL OR (longitude >= -180.00000000 AND longitude <= 180.00000000)),
    CONSTRAINT chk_heritage_items_entry_fee CHECK (entry_fee >= 0.00),
    CONSTRAINT chk_heritage_items_is_featured CHECK (is_featured IN (0, 1))
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Core directory of heritage sites, monuments, and cultural traditions in Bangladesh';