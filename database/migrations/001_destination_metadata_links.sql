-- Migration: 001_destination_metadata_links.sql
-- Adds source references, image attributions, and heritage record links
-- for tourist_destinations and destination_images following live MySQL
-- InnoDB / utf8mb4_unicode_ci conventions.

CREATE TABLE IF NOT EXISTS `destination_sources` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `destination_id` bigint unsigned NOT NULL,
  `source_url` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `source_title` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `source_type` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_destination_sources_dest` (`destination_id`),
  CONSTRAINT `fk_destination_sources_dest`
    FOREIGN KEY (`destination_id`) REFERENCES `tourist_destinations` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `destination_image_attributions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `destination_image_id` bigint unsigned NOT NULL,
  `original_source_url` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `author` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `license_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `license_url` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `attribution_text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_destination_image_attributions_image` (`destination_image_id`),
  CONSTRAINT `fk_destination_image_attributions_image`
    FOREIGN KEY (`destination_image_id`) REFERENCES `destination_images` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `destination_heritage_links` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `destination_id` bigint unsigned NOT NULL,
  `heritage_record_id` bigint unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_destination_heritage_links_pair` (`destination_id`, `heritage_record_id`),
  KEY `idx_destination_heritage_links_heritage` (`heritage_record_id`),
  CONSTRAINT `fk_destination_heritage_links_dest`
    FOREIGN KEY (`destination_id`) REFERENCES `tourist_destinations` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_destination_heritage_links_heritage`
    FOREIGN KEY (`heritage_record_id`) REFERENCES `heritage_records` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
