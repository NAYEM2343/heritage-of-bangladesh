-- ============================================================================
-- File: 09_bookings.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Tourist guide bookings linked to users, guides, and optional heritage items
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql, 04_heritage_items.sql, 05_guides.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS bookings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the guide booking',
    booking_reference VARCHAR(40) NOT NULL COMMENT 'Human-readable unique booking reference (e.g., BKG-2026-000001)',
    user_id BIGINT UNSIGNED NOT NULL COMMENT 'Tourist foreign key referencing users.id',
    guide_id BIGINT UNSIGNED NOT NULL COMMENT 'Booked tour guide foreign key referencing guides.id',
    heritage_item_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Optional primary heritage destination referencing heritage_items.id',
    booking_date DATE NOT NULL COMMENT 'Scheduled calendar date for the guided tour',
    start_time TIME NOT NULL COMMENT 'Scheduled tour start time',
    end_time TIME NULL DEFAULT NULL COMMENT 'Optional scheduled tour end time',
    guest_count TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Total number of tourists included in the booking',
    total_amount DECIMAL(12, 2) NOT NULL COMMENT 'Agreed total booking fee in BDT',
    special_requests TEXT NULL DEFAULT NULL COMMENT 'Optional traveler notes, accessibility needs, or meeting preferences',
    booking_status ENUM(
        'pending',
        'confirmed',
        'in_progress',
        'completed',
        'cancelled',
        'no_show',
        'refunded'
    ) NOT NULL DEFAULT 'pending' COMMENT 'Current lifecycle status of the guide booking',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_bookings_reference (booking_reference),
    KEY idx_bookings_heritage_item_id (heritage_item_id),
    KEY idx_bookings_booking_date (booking_date),
    KEY idx_bookings_status (booking_status),
    KEY idx_bookings_guide_date_status (guide_id, booking_date, booking_status),
    KEY idx_bookings_user_status (user_id, booking_status),

    CONSTRAINT fk_bookings_user_id
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_bookings_guide_id
        FOREIGN KEY (guide_id) REFERENCES guides (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_bookings_heritage_item_id
        FOREIGN KEY (heritage_item_id) REFERENCES heritage_items (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT chk_bookings_reference_not_empty CHECK (CHAR_LENGTH(TRIM(booking_reference)) > 0),
    CONSTRAINT chk_bookings_time_range CHECK (end_time IS NULL OR end_time > start_time),
    CONSTRAINT chk_bookings_guest_count CHECK (guest_count > 0 AND guest_count <= 50),
    CONSTRAINT chk_bookings_total_amount CHECK (total_amount >= 0.00)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Tourist guide reservations for heritage tours across Bangladesh';