-- ============================================================================
-- File: 11_trip_plans.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: User-created heritage trip itineraries and ordered destination stops
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql, 03_districts.sql, 04_heritage_items.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS trip_plans (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the trip plan',
    user_id BIGINT UNSIGNED NOT NULL COMMENT 'Trip owner foreign key referencing users.id',
    primary_district_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Optional primary destination district referencing districts.id',
    trip_title VARCHAR(200) NOT NULL COMMENT 'User-defined title of the heritage itinerary',
    start_date DATE NOT NULL COMMENT 'Planned trip start date',
    end_date DATE NOT NULL COMMENT 'Planned trip end date',
    notes TEXT NULL DEFAULT NULL COMMENT 'Overall itinerary notes, budget reminders, or travel details',
    status ENUM('draft', 'planned', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'planned' COMMENT 'Current lifecycle status of the trip plan',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    KEY idx_trip_plans_primary_district_id (primary_district_id),
    KEY idx_trip_plans_user_status (user_id, status),
    KEY idx_trip_plans_dates (start_date, end_date),

    CONSTRAINT fk_trip_plans_user_id
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_trip_plans_primary_district_id
        FOREIGN KEY (primary_district_id) REFERENCES districts (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT chk_trip_plans_title_not_empty CHECK (CHAR_LENGTH(TRIM(trip_title)) > 0),
    CONSTRAINT chk_trip_plans_date_range CHECK (end_date >= start_date)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='User-created multi-day or single-day heritage travel itineraries';

CREATE TABLE IF NOT EXISTS trip_plan_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the itinerary stop',
    trip_plan_id BIGINT UNSIGNED NOT NULL COMMENT 'Parent trip plan foreign key referencing trip_plans.id',
    heritage_item_id BIGINT UNSIGNED NOT NULL COMMENT 'Scheduled heritage destination referencing heritage_items.id',
    day_number SMALLINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '1-based day index within the trip itinerary',
    stop_order INT UNSIGNED NOT NULL COMMENT '1-based sequential visit order within the trip plan',
    planned_visit_date DATE NULL DEFAULT NULL COMMENT 'Optional specific calendar date scheduled for this stop',
    planned_visit_time TIME NULL DEFAULT NULL COMMENT 'Optional scheduled arrival time for this stop',
    notes TEXT NULL DEFAULT NULL COMMENT 'Stop-specific travel notes, transport tips, or reminders',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_trip_plan_items_plan_order (trip_plan_id, stop_order),
    UNIQUE KEY uq_trip_plan_items_plan_heritage (trip_plan_id, heritage_item_id),
    KEY idx_trip_plan_items_heritage_item_id (heritage_item_id),
    KEY idx_trip_plan_items_plan_day_order (trip_plan_id, day_number, stop_order),

    CONSTRAINT fk_trip_plan_items_trip_plan_id
        FOREIGN KEY (trip_plan_id) REFERENCES trip_plans (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_trip_plan_items_heritage_item_id
        FOREIGN KEY (heritage_item_id) REFERENCES heritage_items (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_trip_plan_items_day_number CHECK (day_number > 0),
    CONSTRAINT chk_trip_plan_items_stop_order CHECK (stop_order > 0)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Ordered heritage destinations scheduled within a user trip plan';