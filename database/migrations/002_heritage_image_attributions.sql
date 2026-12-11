-- Migration: 002_heritage_image_attributions.sql
-- Adds image attribution, license, source, and alt_text metadata for heritage_images
-- mirroring destination_image_attributions in 001_destination_metadata_links.sql.

CREATE TABLE IF NOT EXISTS `heritage_image_attributions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `heritage_image_id` bigint unsigned NOT NULL,
  `original_source_url` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `source_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Wikimedia Commons',
  `author` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `license_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `license_url` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `attribution_text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `alt_text` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_heritage_image_attributions_image` (`heritage_image_id`),
  CONSTRAINT `fk_heritage_image_attributions_image`
    FOREIGN KEY (`heritage_image_id`) REFERENCES `heritage_images` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
