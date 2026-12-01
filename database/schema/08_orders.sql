-- ============================================================================
-- File: 08_orders.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Marketplace order headers and line-item purchase snapshots
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql, 03_districts.sql, 06_marketplace.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS orders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the order',
    user_id BIGINT UNSIGNED NOT NULL COMMENT 'Customer foreign key referencing users.id',
    order_number VARCHAR(40) NOT NULL COMMENT 'Human-readable unique order reference (e.g., HOB-2026-000001)',
    subtotal DECIMAL(12, 2) NOT NULL COMMENT 'Sum of all order item subtotals before shipping and discounts in BDT',
    shipping_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00 COMMENT 'Delivery charge in BDT',
    discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00 COMMENT 'Total applied discount in BDT',
    total_amount DECIMAL(12, 2) NOT NULL COMMENT 'Final payable total (subtotal + shipping_fee - discount_amount) in BDT',
    shipping_name VARCHAR(150) NOT NULL COMMENT 'Recipient full name for delivery',
    shipping_phone VARCHAR(20) NOT NULL COMMENT 'Recipient contact phone number',
    shipping_address VARCHAR(500) NOT NULL COMMENT 'Full street and locality delivery address',
    shipping_district_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Optional delivery district referencing districts.id',
    shipping_postal_code VARCHAR(20) NULL DEFAULT NULL COMMENT 'Postal code for shipping destination',
    order_notes TEXT NULL DEFAULT NULL COMMENT 'Optional customer delivery instructions',
    order_status ENUM(
        'pending',
        'confirmed',
        'processing',
        'shipped',
        'delivered',
        'cancelled',
        'refunded'
    ) NOT NULL DEFAULT 'pending' COMMENT 'Current fulfillment lifecycle status of the order',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Order placement timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_orders_order_number (order_number),
    KEY idx_orders_order_status (order_status),
    KEY idx_orders_user_status (user_id, order_status),
    KEY idx_orders_shipping_district_id (shipping_district_id),
    KEY idx_orders_created_at (created_at),

    CONSTRAINT fk_orders_user_id
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_orders_shipping_district_id
        FOREIGN KEY (shipping_district_id) REFERENCES districts (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT chk_orders_order_number_not_empty CHECK (CHAR_LENGTH(TRIM(order_number)) > 0),
    CONSTRAINT chk_orders_subtotal CHECK (subtotal >= 0.00),
    CONSTRAINT chk_orders_shipping_fee CHECK (shipping_fee >= 0.00),
    CONSTRAINT chk_orders_discount_amount CHECK (discount_amount >= 0.00),
    CONSTRAINT chk_orders_total_amount CHECK (total_amount >= 0.00),
    CONSTRAINT chk_orders_total_amount_calc CHECK (total_amount = (subtotal + shipping_fee - discount_amount)),
    CONSTRAINT chk_orders_shipping_name_not_empty CHECK (CHAR_LENGTH(TRIM(shipping_name)) > 0),
    CONSTRAINT chk_orders_shipping_phone_not_empty CHECK (CHAR_LENGTH(TRIM(shipping_phone)) > 0),
    CONSTRAINT chk_orders_shipping_address_not_empty CHECK (CHAR_LENGTH(TRIM(shipping_address)) > 0)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Customer marketplace orders with shipping details and financial totals';

CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the order line item',
    order_id BIGINT UNSIGNED NOT NULL COMMENT 'Parent order foreign key referencing orders.id',
    product_id BIGINT UNSIGNED NOT NULL COMMENT 'Purchased product foreign key referencing products.id',
    product_name_snapshot VARCHAR(200) NOT NULL COMMENT 'Snapshot of product name at the time of purchase',
    unit_price DECIMAL(10, 2) NOT NULL COMMENT 'Snapshot of unit price in BDT at the time of purchase',
    quantity INT UNSIGNED NOT NULL COMMENT 'Number of units purchased',
    item_subtotal DECIMAL(12, 2) NOT NULL COMMENT 'Line item total (unit_price * quantity) in BDT',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_order_items_order_product (order_id, product_id),
    KEY idx_order_items_product_id (product_id),

    CONSTRAINT fk_order_items_order_id
        FOREIGN KEY (order_id) REFERENCES orders (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_order_items_product_id
        FOREIGN KEY (product_id) REFERENCES products (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_order_items_product_name_not_empty CHECK (CHAR_LENGTH(TRIM(product_name_snapshot)) > 0),
    CONSTRAINT chk_order_items_unit_price CHECK (unit_price >= 0.00),
    CONSTRAINT chk_order_items_quantity CHECK (quantity > 0),
    CONSTRAINT chk_order_items_subtotal_calc CHECK (item_subtotal = (unit_price * quantity))
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Individual purchased items and price snapshots belonging to an order';