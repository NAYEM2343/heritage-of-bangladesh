-- ============================================================================
-- File: seed/07_guides.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: DEMO / TESTING tour guide seed data using valid district IDs.
--              user_id is set to NULL because standalone guide listings do not
--              require a pre-seeded user account; link user_id via UPDATE once
--              corresponding guide accounts are registered in users.
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 05_guides.sql, seed/02_districts.sql
-- ============================================================================

INSERT INTO guides (
    user_id, district_id, guide_name, bio, languages,
    experience_years, price_per_day, availability_status,
    contact_phone, contact_email
) VALUES
    (
        NULL,
        1,
        'Tanvir Ahmed (Demo Guide)',
        '[DEMO DATA] Certified Old Dhaka heritage walk specialist focusing on Mughal forts, Ahsan Manzil, historic mosques, and culinary trails.',
        'Bangla, English',
        7,
        3500.00,
        'available',
        '+8801700001001',
        'demo.guide.dhaka@example.com'
    ),
    (
        NULL,
        9,
        'Nusrat Jahan (Demo Guide)',
        '[DEMO DATA] Cultural storyteller leading guided tours across Panam City, Sonargaon Folk Art Museum, and Jamdani weaving villages.',
        'Bangla, English, Hindi',
        5,
        3000.00,
        'available',
        '+8801700001002',
        'demo.guide.sonargaon@example.com'
    ),
    (
        NULL,
        52,
        'Kamrul Hasan (Demo Guide)',
        '[DEMO DATA] Sylhet nature and heritage guide specializing in Ratargul Swamp Forest, Tanguar Haor expeditions, and Sufi shrine history.',
        'Bangla, English, Sylheti',
        8,
        4000.00,
        'available',
        '+8801700001003',
        'demo.guide.sylhet@example.com'
    ),
    (
        NULL,
        33,
        'Mahmudul Karim (Demo Guide)',
        '[DEMO DATA] UNESCO Mosque City of Bagerhat and Sundarbans eco-heritage guide with deep expertise in Khan Jahan Ali architecture.',
        'Bangla, English',
        10,
        4200.00,
        'available',
        '+8801700001004',
        'demo.guide.bagerhat@example.com'
    ),
    (
        NULL,
        28,
        'Subrata Roy (Demo Guide)',
        '[DEMO DATA] North Bengal archaeological guide covering Somapura Mahavihara (Paharpur), Mahasthangarh, and Puthia terracotta temples.',
        'Bangla, English',
        6,
        3200.00,
        'available',
        '+8801700001005',
        'demo.guide.naogaon@example.com'
    ),
    (
        NULL,
        14,
        'Mong Thowai Marma (Demo Guide)',
        '[DEMO DATA] Hill Tracts cultural and trekking guide specializing in Bandarban monasteries, local Marma heritage, and community homestays.',
        'Bangla, English, Marma',
        9,
        4500.00,
        'busy',
        '+8801700001006',
        'demo.guide.bandarban@example.com'
    ),
    (
        NULL,
        53,
        'Farhana Akter (Demo Guide)',
        '[DEMO DATA] Architectural heritage guide for Kantajew Temple terracotta iconography, Ramsagar, and Tajhat Palace in Rangpur.',
        'Bangla, English',
        4,
        2800.00,
        'available',
        '+8801700001007',
        'demo.guide.dinajpur@example.com'
    ),
    (
        NULL,
        44,
        'Rezaul Islam (Demo Guide)',
        '[DEMO DATA] Southern riverine heritage guide organizing backwater tours to Bhimruli Floating Market, Guthia Mosque, and Kuakata.',
        'Bangla, English',
        6,
        3300.00,
        'available',
        '+8801700001008',
        'demo.guide.barishal@example.com'
    );