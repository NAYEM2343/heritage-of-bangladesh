-- ============================================================================
-- File: 07_cart.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Persistent user shopping cart items for the heritage marketplace
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql, 06_marketplace.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS cart_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the cart item entry',
    user_id BIGINT UNSIGNED NOT NULL COMMENT 'Foreign key referencing users.id',
    product_id BIGINT UNSIGNED NOT NULL COMMENT 'Foreign key referencing products.id',
    quantity INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Selected quantity of the product in the cart',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_cart_items_user_product (user_id, product_id),
    KEY idx_cart_items_product_id (product_id),

    CONSTRAINT fk_cart_items_user_id
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_cart_items_product_id
        FOREIGN KEY (product_id) REFERENCES products (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT chk_cart_items_quantity CHECK (quantity > 0)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Active shopping cart entries preventing duplicate products per user';