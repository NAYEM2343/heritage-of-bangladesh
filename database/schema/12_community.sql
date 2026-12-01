-- ============================================================================
-- File: 12_community.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Community stories, heritage travel posts, and moderation workflow
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql, 03_districts.sql, 04_heritage_items.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS community_posts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the community post',
    user_id BIGINT UNSIGNED NOT NULL COMMENT 'Author foreign key referencing users.id',
    heritage_item_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Optional heritage destination tag referencing heritage_items.id',
    district_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Optional district tag referencing districts.id',
    title VARCHAR(200) NOT NULL COMMENT 'Headline or title of the community post',
    content TEXT NOT NULL COMMENT 'Main post body, story, or travel experience',
    image_url VARCHAR(500) NULL DEFAULT NULL COMMENT 'Optional cover or attached photo URL',
    post_status ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'published' COMMENT 'Author-controlled publication status',
    moderation_status ENUM('pending', 'approved', 'rejected', 'flagged') NOT NULL DEFAULT 'pending' COMMENT 'Admin moderation review status',
    moderated_by BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Optional admin user who reviewed the post referencing users.id',
    moderated_at TIMESTAMP NULL DEFAULT NULL COMMENT 'Timestamp of the most recent moderation action',
    moderation_notes VARCHAR(500) NULL DEFAULT NULL COMMENT 'Optional internal or user-facing moderation feedback',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    KEY idx_community_posts_user_id (user_id),
    KEY idx_community_posts_heritage_item_id (heritage_item_id),
    KEY idx_community_posts_district_id (district_id),
    KEY idx_community_posts_moderated_by (moderated_by),
    KEY idx_community_posts_status_moderation (post_status, moderation_status),
    KEY idx_community_posts_created_at (created_at),
    FULLTEXT KEY ft_community_posts_search (title, content),

    CONSTRAINT fk_community_posts_user_id
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_community_posts_heritage_item_id
        FOREIGN KEY (heritage_item_id) REFERENCES heritage_items (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT fk_community_posts_district_id
        FOREIGN KEY (district_id) REFERENCES districts (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT fk_community_posts_moderated_by
        FOREIGN KEY (moderated_by) REFERENCES users (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT chk_community_posts_title_not_empty CHECK (CHAR_LENGTH(TRIM(title)) > 0),
    CONSTRAINT chk_community_posts_content_not_empty CHECK (CHAR_LENGTH(TRIM(content)) > 0)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='User-generated community stories and discussions linked to heritage sites and districts';