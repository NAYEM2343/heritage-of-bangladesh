-- ============================================================================
-- File: 10_payments.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Simulated-only payment transactions for marketplace orders and guide bookings
-- Security Note: Never store real card PANs, CVVs, mobile wallet PINs, or OTPs
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql, 08_orders.sql, 09_bookings.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS payments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Primary unique identifier for the payment transaction',
    user_id BIGINT UNSIGNED NOT NULL COMMENT 'Payer foreign key referencing users.id',
    order_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Marketplace order reference (mutually exclusive with booking_id)',
    booking_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Guide booking reference (mutually exclusive with order_id)',
    payment_reference VARCHAR(64) NOT NULL COMMENT 'Unique payment or simulated gateway transaction reference ID',
    payment_method ENUM('bkash', 'nagad', 'card') NOT NULL COMMENT 'Supported payment channel',
    gateway_provider VARCHAR(50) NULL DEFAULT NULL COMMENT 'Non-sensitive simulated gateway or card network label (e.g., bKash Sandbox, Nagad Sandbox, Visa)',
    masked_account VARCHAR(32) NULL DEFAULT NULL COMMENT 'Non-sensitive masked display label only (e.g., **** 4242 or 017****8901); never store raw credentials',
    currency CHAR(3) NOT NULL DEFAULT 'BDT' COMMENT 'ISO 4217 3-letter uppercase currency code',
    amount DECIMAL(12, 2) NOT NULL COMMENT 'Transaction amount in specified currency',
    transaction_status ENUM(
        'pending',
        'processing',
        'completed',
        'failed',
        'cancelled',
        'refunded'
    ) NOT NULL DEFAULT 'pending' COMMENT 'Current settlement status of the payment transaction',
    is_simulated TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Enforced simulated-only sandbox flag (must always be 1)',
    paid_at TIMESTAMP NULL DEFAULT NULL COMMENT 'Timestamp when the transaction was marked completed',
    failure_reason VARCHAR(255) NULL DEFAULT NULL COMMENT 'Optional non-sensitive error message if the payment failed',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',

    PRIMARY KEY (id),
    UNIQUE KEY uq_payments_reference (payment_reference),
    KEY idx_payments_user_id (user_id),
    KEY idx_payments_order_id (order_id),
    KEY idx_payments_booking_id (booking_id),
    KEY idx_payments_method_status (payment_method, transaction_status),
    KEY idx_payments_status_created (transaction_status, created_at),

    CONSTRAINT fk_payments_user_id
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    -- ON UPDATE RESTRICT is required on order_id and booking_id to satisfy MySQL 8.0
    -- compatibility with chk_payments_exclusive_target below.
    CONSTRAINT fk_payments_order_id
        FOREIGN KEY (order_id) REFERENCES orders (id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_payments_booking_id
        FOREIGN KEY (booking_id) REFERENCES bookings (id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT chk_payments_reference_not_empty CHECK (CHAR_LENGTH(TRIM(payment_reference)) > 0),
    CONSTRAINT chk_payments_masked_account_safe CHECK (
        masked_account IS NULL
        OR (
            CHAR_LENGTH(TRIM(masked_account)) > 0
            AND NOT REGEXP_LIKE(masked_account, '[0-9]{13,19}')
        )
    ),
    CONSTRAINT chk_payments_currency_format CHECK (REGEXP_LIKE(currency, '^[A-Z]{3}$', 'c')),
    CONSTRAINT chk_payments_amount_positive CHECK (amount > 0.00),
    CONSTRAINT chk_payments_simulated_only CHECK (is_simulated = 1),
    CONSTRAINT chk_payments_exclusive_target CHECK (
        (order_id IS NOT NULL AND booking_id IS NULL)
        OR (order_id IS NULL AND booking_id IS NOT NULL)
    )
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='Simulated-only payment records for marketplace orders and tour guide bookings';