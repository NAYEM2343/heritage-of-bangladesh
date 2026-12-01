-- ============================================================================
-- File: seed/02_districts.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Seed data for all 64 official districts of Bangladesh
--              linked to the 8 official division IDs (1–8)
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 03_districts.sql, seed/01_divisions.sql
-- ============================================================================

INSERT INTO districts (id, division_id, district_name, district_name_bn, slug, latitude, longitude) VALUES
    -- Division 1: Dhaka (13 districts)
    (1,  1, 'Dhaka',        'ঢাকা',        'dhaka',        23.81033200, 90.41251800),
    (2,  1, 'Faridpur',     'ফরিদপুর',     'faridpur',     23.60708200, 89.84294100),
    (3,  1, 'Gazipur',      'গাজীপুর',      'gazipur',      23.99994100, 90.42027300),
    (4,  1, 'Gopalganj',    'গোপালগঞ্জ',    'gopalganj',    23.00508600, 89.82660600),
    (5,  1, 'Kishoreganj',  'কিশোরগঞ্জ',  'kishoreganj',  24.44493700, 90.77657500),
    (6,  1, 'Madaripur',    'মাদারীপুর',    'madaripur',    23.16410200, 90.18968100),
    (7,  1, 'Manikganj',    'মানিকগঞ্জ',    'manikganj',    23.86441500, 90.00472400),
    (8,  1, 'Munshiganj',   'মুন্সীগঞ্জ',   'munshiganj',   23.54223100, 90.53051900),
    (9,  1, 'Narayanganj',  'নারায়ণগঞ্জ',  'narayanganj',  23.62377500, 90.50000100),
    (10, 1, 'Narsingdi',    'নরসিংদী',    'narsingdi',    23.93223300, 90.71541000),
    (11, 1, 'Rajbari',      'রাজবাড়ী',      'rajbari',      23.75743100, 89.64446600),
    (12, 1, 'Shariatpur',   'শরীয়তপুর',   'shariatpur',   23.24232100, 90.43477100),
    (13, 1, 'Tangail',      'টাঙ্গাইল',      'tangail',      24.25134600, 89.91671300),

    -- Division 2: Chattogram (11 districts)
    (14, 2, 'Bandarban',    'বান্দরবান',    'bandarban',    22.19532800, 92.21837700),
    (15, 2, 'Brahmanbaria', 'ব্রাহ্মণবাড়িয়া', 'brahmanbaria', 23.95709000, 91.11192900),
    (16, 2, 'Chandpur',     'চাঁদপুর',     'chandpur',     23.23325800, 90.67129100),
    (17, 2, 'Chattogram',   'চট্টগ্রাম',   'chattogram',   22.35685100, 91.78318200),
    (18, 2, 'Cox''s Bazar', 'কক্সবাজার',   'coxs-bazar',   21.42722800, 92.00580700),
    (19, 2, 'Cumilla',      'কুমিল্লা',      'cumilla',      23.46065700, 91.18090700),
    (20, 2, 'Feni',         'ফেনী',         'feni',         23.01591300, 91.39758300),
    (21, 2, 'Khagrachhari', 'খাগড়াছড়ি', 'khagrachhari', 23.11928500, 91.98466300),
    (22, 2, 'Lakshmipur',   'লক্ষ্মীপুর',   'lakshmipur',   22.94467400, 90.82819100),
    (23, 2, 'Noakhali',     'নোয়াখালী',     'noakhali',     22.86956300, 91.09939800),
    (24, 2, 'Rangamati',    'রাঙ্গামাটি',    'rangamati',    22.73241700, 92.29851300),

    -- Division 3: Rajshahi (8 districts)
    (25, 3, 'Bogura',          'বগুড়া',          'bogura',          24.84652300, 89.37775500),
    (26, 3, 'Chapainawabganj', 'চাঁপাইনবাবগঞ্জ', 'chapainawabganj', 24.59650300, 88.27751200),
    (27, 3, 'Joypurhat',       'জয়পুরহাট',       'joypurhat',       25.09680200, 89.02271300),
    (28, 3, 'Naogaon',         'নওগাঁ',         'naogaon',         24.79361700, 88.93179700),
    (29, 3, 'Natore',          'নাটোর',          'natore',          24.42055600, 89.00028200),
    (30, 3, 'Pabna',           'পাবনা',           'pabna',           24.00635500, 89.23720100),
    (31, 3, 'Rajshahi',        'রাজশাহী',        'rajshahi',        24.37451500, 88.60416600),
    (32, 3, 'Sirajganj',       'সিরাজগঞ্জ',       'sirajganj',       24.45339800, 89.70068200),

    -- Division 4: Khulna (10 districts)
    (33, 4, 'Bagerhat',  'বাগেরহাট',  'bagerhat',  22.65156800, 89.78593800),
    (34, 4, 'Chuadanga', 'চুয়াডাঙ্গা', 'chuadanga', 23.64019600, 88.84184100),
    (35, 4, 'Jashore',   'যশোর',   'jashore',   23.16643100, 89.20811300),
    (36, 4, 'Jhenaidah', 'ঝিনাইদহ', 'jhenaidah', 23.54481800, 89.15392100),
    (37, 4, 'Khulna',    'খুলনা',    'khulna',    22.84564100, 89.54032800),
    (38, 4, 'Kushtia',   'কুষ্টিয়া',   'kushtia',   23.90125800, 89.12048200),
    (39, 4, 'Magura',    'মাগুরা',    'magura',    23.48733700, 89.41995600),
    (40, 4, 'Meherpur',  'মেহেরপুর',  'meherpur',  23.76221300, 88.63182100),
    (41, 4, 'Narail',    'নড়াইল',    'narail',    23.17253400, 89.51267200),
    (42, 4, 'Satkhira',  'সাতক্ষীরা',  'satkhira',  22.71850000, 89.07050000),

    -- Division 5: Barishal (6 districts)
    (43, 5, 'Barguna',    'বরগুনা',    'barguna',    22.15918200, 90.12558100),
    (44, 5, 'Barishal',   'বরিশাল',   'barishal',   22.70100200, 90.35345100),
    (45, 5, 'Bhola',      'ভোলা',      'bhola',      22.68592300, 90.64817900),
    (46, 5, 'Jhalokati',  'ঝালকাঠি',  'jhalokati',  22.64059500, 90.19870000),
    (47, 5, 'Patuakhali', 'পটুয়াখালী', 'patuakhali', 22.35963200, 90.32987100),
    (48, 5, 'Pirojpur',   'পিরোজপুর',   'pirojpur',   22.58410000, 89.97200000),

    -- Division 6: Sylhet (4 districts)
    (49, 6, 'Habiganj',    'হবিগঞ্জ',    'habiganj',    24.37494500, 91.41553000),
    (50, 6, 'Moulvibazar', 'মৌলভীবাজার', 'moulvibazar', 24.48293400, 91.77741700),
    (51, 6, 'Sunamganj',   'সুনামগঞ্জ',   'sunamganj',   25.06580400, 91.39501200),
    (52, 6, 'Sylhet',      'সিলেট',      'sylhet',      24.89492900, 91.86870600),

    -- Division 7: Rangpur (8 districts)
    (53, 7, 'Dinajpur',    'দিনাজপুর',    'dinajpur',    25.62170600, 88.63545000),
    (54, 7, 'Gaibandha',   'গাইবান্ধা',   'gaibandha',   25.32875100, 89.52808800),
    (55, 7, 'Kurigram',    'কুড়িগ্রাম',    'kurigram',    25.80544500, 89.63617400),
    (56, 7, 'Lalmonirhat', 'লালমনিরহাট', 'lalmonirhat', 25.99233900, 89.28472500),
    (57, 7, 'Nilphamari',  'নীলফামারী',  'nilphamari',  25.93179400, 88.85600600),
    (58, 7, 'Panchagarh',  'পঞ্চগড়',     'panchagarh',  26.34110000, 88.55416100),
    (59, 7, 'Rangpur',     'রংপুর',       'rangpur',     25.74389200, 89.27522700),
    (60, 7, 'Thakurgaon',  'ঠাকুরগাঁও',   'thakurgaon',  26.03369500, 88.46168300),

    -- Division 8: Mymensingh (4 districts)
    (61, 8, 'Jamalpur',   'জামালপুর',   'jamalpur',   24.93753300, 89.93777500),
    (62, 8, 'Mymensingh', 'ময়মনসিংহ', 'mymensingh', 24.74714900, 90.42027300),
    (63, 8, 'Netrokona',  'নেত্রকোনা',  'netrokona',  24.87095500, 90.72788700),
    (64, 8, 'Sherpur',    'শেরপুর',    'sherpur',    25.02049300, 90.01529700);