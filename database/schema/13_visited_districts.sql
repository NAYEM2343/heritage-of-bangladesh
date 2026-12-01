-- ============================================================================
-- File: 13_visited_districts.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Personal 64-district travel progress tracker per user
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql, 03_districts.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS visited_districts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the visited district entry',
    user_id BIGINT UNSIGNED NOT NULL COMMENT 'Traveler foreign key referencing users.id',
    district_id BIGINT UNSIGNED NOT NULL COMMENT 'Visited district foreign key referencing districts.id',
    visit_date DATE NULL DEFAULT NULL COMMENT 'Optional calendar date of the visit',
    notes TEXT NULL DEFAULT NULL COMMENT 'Optional personal memories, highlights, or travel notes',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_visited_districts_user_district (user_id, district_id),
    KEY idx_visited_districts_district_id (district_id),
    KEY idx_visited_districts_user_visit_date (user_id, visit_date),

    CONSTRAINT fk_visited_districts_user_id
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_visited_districts_district_id
        FOREIGN KEY (district_id) REFERENCES districts (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_visited_districts_visit_date_min CHECK (visit_date IS NULL OR visit_date >= '1900-01-01')
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Unique per-user tracking of visited districts across Bangladesh';