-- ============================================================================
-- File: seed/08_products.sql
-- Project: Heritage of Bangladesh — A Unified Digital Heritage Platform
-- Description: Sample Bangladesh heritage marketplace products (GI crafts,
--              handicrafts, local goods, and cultural souvenirs) using valid
--              district IDs
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Dependencies: 06_marketplace.sql, seed/02_districts.sql
-- ============================================================================

INSERT INTO products (
    seller_id, district_id, product_name, product_name_bn, slug,
    description, category, price, stock_quantity, product_image, status
) VALUES
    (
        NULL,
        9,
        'Handwoven Dhakai Jamdani Saree (84 Count)',
        'হাতে বোনা ঢাকাই জামদানি শাড়ি (৮৪ কাউন্ট)',
        'dhakai-jamdani-saree-84-count',
        'Authentic GI-certified handloom Jamdani saree woven by master weavers of Rupganj, Narayanganj, featuring classic panna-hajar floral motifs in fine cotton.',
        'textile_jamdani',
        14500.00,
        12,
        '/images/products/dhakai-jamdani-saree.jpg',
        'active'
    ),
    (
        NULL,
        13,
        'Tangail Traditional Handloom Cotton Saree',
        'টাঙ্গাইল ঐতিহ্যবাহী তাঁতের সুতি শাড়ি',
        'tangail-traditional-handloom-saree',
        'UNESCO-recognized Tangail weaving craft featuring breathable handspun cotton and intricate extra-weft border designs from Pathrail weaving villages.',
        'textile_jamdani',
        3200.00,
        28,
        '/images/products/tangail-handloom-saree.jpg',
        'active'
    ),
    (
        NULL,
        61,
        'Jamalpur Hand-Embroidered Nakshi Kantha Quilt',
        'জামালপুরের হাতে সেলাই করা নকশিকাঁথা',
        'jamalpur-nakshi-kantha-quilt',
        'Heirloom-grade cotton Nakshi Kantha meticulously stitched by rural women artisans of Jamalpur using traditional running-stitch lotus and folk motifs.',
        'nakshi_kantha',
        4800.00,
        18,
        '/images/products/jamalpur-nakshi-kantha.jpg',
        'active'
    ),
    (
        NULL,
        52,
        'Sylhet Handwoven Shital Pati Floor Mat',
        'সিলেটের হাতে বোনা শীতলপাটি',
        'sylhet-shital-pati-floor-mat',
        'Naturally cooling reed floor mat woven from murta cane strips by Sylhet artisans, representing UNESCO-listed Intangible Cultural Heritage.',
        'bamboo_cane',
        2600.00,
        22,
        '/images/products/sylhet-shital-pati.jpg',
        'active'
    ),
    (
        NULL,
        59,
        'Rangpur Traditional Woven Shatranji Rug',
        'রংপুরের ঐতিহ্যবাহী শতরঞ্জি গালিচা',
        'rangpur-traditional-shatranji-rug',
        'GI-certified handwoven thick cotton Shatranji floor rug from Nishbetganj, Rangpur, decorated with timeless geometric heritage patterns.',
        'handicraft',
        2200.00,
        35,
        '/images/products/rangpur-shatranji-rug.jpg',
        'active'
    ),
    (
        NULL,
        1,
        'Dhamrai Lost-Wax Cast Brass Heritage Elephant',
        'ধামরাইয়ের পিতলের ঐতিহ্যবাহী হাতি',
        'dhamrai-brass-heritage-elephant',
        'Handcrafted solid brass decorative sculpture made using centuries-old lost-wax metal casting techniques practiced by Dhamrai artisans.',
        'brass_metalwork',
        3650.00,
        15,
        '/images/products/dhamrai-brass-elephant.jpg',
        'active'
    ),
    (
        NULL,
        53,
        'Kantajew Motif Terracotta Wall Plaque',
        'কান্তজিউ নকশার টেরাকোটা দেয়াল ফলক',
        'kantajew-terracotta-wall-plaque',
        'Kiln-fired Bengal red clay wall relief inspired by the historic 18th-century terracotta panels of Kantajew Temple in Dinajpur.',
        'pottery_terracotta',
        1250.00,
        40,
        '/images/products/kantajew-terracotta-plaque.jpg',
        'active'
    ),
    (
        NULL,
        31,
        'Rajshahi Pure Mulberry Silk Scarf',
        'রাজশাহী খাঁটি সিল্ক স্কার্ফ',
        'rajshahi-pure-silk-scarf',
        'Lightweight, lustrous GI-certified Rajshahi mulberry silk scarf hand-printed with motifs inspired by Puthia and Bagha architectural reliefs.',
        'handicraft',
        1950.00,
        30,
        '/images/products/rajshahi-silk-scarf.jpg',
        'active'
    ),
    (
        NULL,
        1,
        'Old Dhaka Hand-Painted Rickshaw Art Tray',
        'পুরান ঢাকার হাতে আঁকা রিকশা আর্ট ট্রে',
        'old-dhaka-rickshaw-art-tray',
        'Vibrant enamel hand-painted metal serving tray crafted by Old Dhaka rickshaw artists, celebrating UNESCO-recognized Bangladeshi rickshaw painting.',
        'folk_art',
        1150.00,
        45,
        '/images/products/rickshaw-art-tray.jpg',
        'active'
    ),
    (
        NULL,
        14,
        'Bandarban Handloom Tribal Cushion Cover Set',
        'বান্দরবানের তাঁতে বোনা পাহাড়ি কুশন কভার সেট',
        'bandarban-handloom-cushion-cover-set',
        'Set of two backstrap-loom woven cotton cushion covers featuring traditional Marma and Bawm geometric stripes crafted in Bandarban.',
        'handicraft',
        1400.00,
        25,
        '/images/products/bandarban-cushion-covers.jpg',
        'active'
    ),
    (
        NULL,
        33,
        'Sixty Dome Mosque Miniature Souvenir Replica',
        'ষাট গম্বুজ মসজিদ ক্ষুদ্র স্মারক রেপ্লিকা',
        'sixty-dome-mosque-souvenir-replica',
        'Detailed artisan-cast tabletop souvenir model commemorating the UNESCO World Heritage Sixty Dome Mosque of Bagerhat.',
        'souvenir',
        950.00,
        50,
        '/images/products/sixty-dome-souvenir.jpg',
        'active'
    ),
    (
        NULL,
        1,
        'Heritage of Bangladesh: Illustrated 64-District Guidebook',
        'বাংলার ঐতিহ্য: সচিত্র ৬৪ জেলা ভ্রমণ ও ঐতিহ্য নির্দেশিকা',
        'heritage-of-bangladesh-illustrated-guidebook',
        'Bilingual English-Bangla hardcover coffee-table guidebook featuring architectural histories, maps, and photographic essays across all 64 districts.',
        'books_publications',
        1650.00,
        60,
        '/images/products/heritage-guidebook-bd.jpg',
        'active'
    );