-- ============================================================================
-- File: seed/01_divisions.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Seed data for all 8 official administrative divisions of Bangladesh
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 02_divisions.sql
-- ============================================================================

INSERT INTO divisions (id, division_name, division_name_bn, slug) VALUES
    (1, 'Dhaka', 'ঢাকা', 'dhaka'),
    (2, 'Chattogram', 'চট্টগ্রাম', 'chattogram'),
    (3, 'Rajshahi', 'রাজশাহী', 'rajshahi'),
    (4, 'Khulna', 'খুলনা', 'khulna'),
    (5, 'Barishal', 'বরিশাল', 'barishal'),
    (6, 'Sylhet', 'সিলেট', 'sylhet'),
    (7, 'Rangpur', 'রংপুর', 'rangpur'),
    (8, 'Mymensingh', 'ময়মনসিংহ', 'mymensingh');