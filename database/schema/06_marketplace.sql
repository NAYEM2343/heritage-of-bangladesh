-- ============================================================================
-- File: 06_marketplace.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Traditional crafts and heritage marketplace products catalog
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql, 03_districts.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS products (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the product',
    seller_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Optional foreign key referencing users.id for the artisan or seller',
    district_id BIGINT UNSIGNED NOT NULL COMMENT 'Origin district of the heritage product referencing districts.id',
    product_name VARCHAR(200) NOT NULL COMMENT 'Product title in English',
    product_name_bn VARCHAR(200) NOT NULL COMMENT 'Product title in Bangla',
    slug VARCHAR(220) NOT NULL COMMENT 'URL-friendly unique product identifier',
    description TEXT NOT NULL COMMENT 'Detailed description, materials, and cultural craftsmanship notes',
    category ENUM(
        'handicraft',
        'textile_jamdani',
        'nakshi_kantha',
        'pottery_terracotta',
        'brass_metalwork',
        'bamboo_cane',
        'traditional_jewelry',
        'folk_art',
        'books_publications',
        'souvenir',
        'other'
    ) NOT NULL COMMENT 'Marketplace product category',
    price DECIMAL(10, 2) NOT NULL COMMENT 'Unit retail price in BDT',
    stock_quantity INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Available inventory count',
    product_image VARCHAR(500) NULL DEFAULT NULL COMMENT 'Primary product image URL or storage path',
    status ENUM('draft', 'active', 'out_of_stock', 'archived') NOT NULL DEFAULT 'active' COMMENT 'Marketplace listing lifecycle status',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_products_slug (slug),
    KEY idx_products_seller_id (seller_id),
    KEY idx_products_category (category),
    KEY idx_products_status (status),
    KEY idx_products_district_category_status (district_id, category, status),
    KEY idx_products_price (price),
    FULLTEXT KEY ft_products_search (product_name, product_name_bn, description),

    CONSTRAINT fk_products_seller_id
        FOREIGN KEY (seller_id) REFERENCES users (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT fk_products_district_id
        FOREIGN KEY (district_id) REFERENCES districts (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_products_name_not_empty CHECK (CHAR_LENGTH(TRIM(product_name)) > 0),
    CONSTRAINT chk_products_name_bn_not_empty CHECK (CHAR_LENGTH(TRIM(product_name_bn)) > 0),
    CONSTRAINT chk_products_slug_format CHECK (REGEXP_LIKE(slug, '^[a-z0-9]+(-[a-z0-9]+)*$', 'c')),
    CONSTRAINT chk_products_price CHECK (price >= 0.00)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Heritage crafts, GI products, and cultural marketplace items';