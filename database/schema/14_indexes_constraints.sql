-- ============================================================================
-- File: 14_indexes_constraints.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Additional composite indexes and data integrity constraints
--              across all Phase A–D tables, dropping shadowed shorter indexes
--              in separate statements to preserve MySQL 8.0 FK index coverage
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 01_users.sql through 13_visited_districts.sql (audited versions)
-- ============================================================================

-- 1. users: Admin search by display name and validation for optional contact/media fields
ALTER TABLE users
    ADD INDEX idx_users_name (name),
    ADD CONSTRAINT chk_users_phone_format
        CHECK (phone IS NULL OR REGEXP_LIKE(phone, '^[+0-9() -]{7,20}$')),
    ADD CONSTRAINT chk_users_profile_image_not_empty
        CHECK (profile_image IS NULL OR CHAR_LENGTH(TRIM(profile_image)) > 0);

-- 2. districts: Ordered district lookups per division and paired coordinate integrity
ALTER TABLE districts
    ADD INDEX idx_districts_division_name (division_id, district_name),
    ADD CONSTRAINT chk_districts_coordinates_pair
        CHECK (
            (latitude IS NULL AND longitude IS NULL)
            OR (latitude IS NOT NULL AND longitude IS NOT NULL)
        );
ALTER TABLE districts
    DROP INDEX idx_districts_division_id;

-- 3. heritage_items: Public catalog filter/sort paths and content/coordinate checks
ALTER TABLE heritage_items
    ADD INDEX idx_heritage_items_status_district_category (status, district_id, category),
    ADD INDEX idx_heritage_items_status_category_created (status, category, created_at),
    ADD INDEX idx_heritage_items_status_featured_created (status, is_featured, created_at),
    ADD CONSTRAINT chk_heritage_items_coordinates_pair
        CHECK (
            (latitude IS NULL AND longitude IS NULL)
            OR (latitude IS NOT NULL AND longitude IS NOT NULL)
        ),
    ADD CONSTRAINT chk_heritage_items_description_not_empty
        CHECK (CHAR_LENGTH(TRIM(description)) > 0);

-- 4. guides: Price/experience sorting for available guides per district and phone validation
ALTER TABLE guides
    ADD INDEX idx_guides_district_avail_price (district_id, availability_status, price_per_day),
    ADD INDEX idx_guides_district_avail_experience (district_id, availability_status, experience_years),
    ADD CONSTRAINT chk_guides_contact_phone_format
        CHECK (REGEXP_LIKE(contact_phone, '^[+0-9() -]{7,20}$'));
ALTER TABLE guides
    DROP INDEX idx_guides_district_availability;

-- 5. products: Storefront filtering, seller inventory management, and stock-status consistency
ALTER TABLE products
    ADD INDEX idx_products_status_category_price (status, category, price),
    ADD INDEX idx_products_seller_status_created (seller_id, status, created_at),
    ADD INDEX idx_products_status_stock (status, stock_quantity),
    ADD CONSTRAINT chk_products_description_not_empty
        CHECK (CHAR_LENGTH(TRIM(description)) > 0),
    ADD CONSTRAINT chk_products_out_of_stock_qty
        CHECK (status <> 'out_of_stock' OR stock_quantity = 0);
ALTER TABLE products
    DROP INDEX idx_products_status,
    DROP INDEX idx_products_seller_id;

-- 6. cart_items: Recent cart ordering and reasonable per-line quantity cap
ALTER TABLE cart_items
    ADD INDEX idx_cart_items_user_updated (user_id, updated_at),
    ADD CONSTRAINT chk_cart_items_max_quantity
        CHECK (quantity <= 1000);

-- 7. orders: Customer order history, admin fulfillment queue, and phone format
ALTER TABLE orders
    ADD INDEX idx_orders_user_created (user_id, created_at),
    ADD INDEX idx_orders_status_created (order_status, created_at),
    ADD CONSTRAINT chk_orders_shipping_phone_format
        CHECK (REGEXP_LIKE(shipping_phone, '^[+0-9() -]{7,20}$'));
ALTER TABLE orders
    DROP INDEX idx_orders_order_status;

-- 8. order_items: Time-based product sales analytics
ALTER TABLE order_items
    ADD INDEX idx_order_items_product_created (product_id, created_at);
ALTER TABLE order_items
    DROP INDEX idx_order_items_product_id;

-- 9. bookings: Tourist itinerary timeline, guide slot conflict checks, and admin date queues
ALTER TABLE bookings
    ADD INDEX idx_bookings_user_date (user_id, booking_date),
    ADD INDEX idx_bookings_guide_date_start (guide_id, booking_date, start_time),
    ADD INDEX idx_bookings_status_date (booking_status, booking_date);
ALTER TABLE bookings
    DROP INDEX idx_bookings_status;

-- 10. payments: Per-order/booking payment lookups, reconciliation reporting, and state integrity
ALTER TABLE payments
    ADD INDEX idx_payments_order_status (order_id, transaction_status),
    ADD INDEX idx_payments_booking_status (booking_id, transaction_status),
    ADD INDEX idx_payments_user_created (user_id, created_at),
    ADD INDEX idx_payments_paid_at (paid_at),
    ADD CONSTRAINT chk_payments_completed_paid_at
        CHECK (transaction_status <> 'completed' OR paid_at IS NOT NULL),
    ADD CONSTRAINT chk_payments_failure_reason_not_empty
        CHECK (failure_reason IS NULL OR CHAR_LENGTH(TRIM(failure_reason)) > 0);
ALTER TABLE payments
    DROP INDEX idx_payments_order_id,
    DROP INDEX idx_payments_booking_id,
    DROP INDEX idx_payments_user_id;

-- 11. trip_plans: Chronological trip lists by user and destination district
ALTER TABLE trip_plans
    ADD INDEX idx_trip_plans_user_start_date (user_id, start_date),
    ADD INDEX idx_trip_plans_district_start_date (primary_district_id, start_date);
ALTER TABLE trip_plans
    DROP INDEX idx_trip_plans_primary_district_id;

-- 12. trip_plan_items: Chronological schedule ordering within an itinerary
ALTER TABLE trip_plan_items
    ADD INDEX idx_trip_plan_items_plan_visit_dt (trip_plan_id, planned_visit_date, planned_visit_time);

-- 13. community_posts: Public/district/heritage feed sorting and moderation timestamp integrity
ALTER TABLE community_posts
    ADD INDEX idx_community_posts_feed (post_status, moderation_status, created_at),
    ADD INDEX idx_community_posts_district_feed (district_id, post_status, moderation_status, created_at),
    ADD INDEX idx_community_posts_heritage_feed (heritage_item_id, post_status, moderation_status, created_at),
    ADD INDEX idx_community_posts_user_status_created (user_id, post_status, created_at),
    ADD CONSTRAINT chk_community_posts_image_url_not_empty
        CHECK (image_url IS NULL OR CHAR_LENGTH(TRIM(image_url)) > 0),
    ADD CONSTRAINT chk_community_posts_moderated_at
        CHECK (moderation_status NOT IN ('approved', 'rejected') OR moderated_at IS NOT NULL);
ALTER TABLE community_posts
    DROP INDEX idx_community_posts_status_moderation,
    DROP INDEX idx_community_posts_district_id,
    DROP INDEX idx_community_posts_heritage_item_id,
    DROP INDEX idx_community_posts_user_id;

-- 14. visited_districts: District visitor timeline analytics and recent user check-ins
ALTER TABLE visited_districts
    ADD INDEX idx_visited_districts_district_visit_date (district_id, visit_date),
    ADD INDEX idx_visited_districts_user_created (user_id, created_at);
ALTER TABLE visited_districts
    DROP INDEX idx_visited_districts_district_id;