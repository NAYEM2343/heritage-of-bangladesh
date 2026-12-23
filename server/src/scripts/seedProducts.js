const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const pool = require('../config/db');

const SELLER_PROFILES = {
  'Sonargaon Jamdani Looms': {
    districtName: 'Narayanganj',
    description: 'Family-run pit-loom weaving studio in Narayanganj specializing in fine cotton and half-silk Jamdani.',
    registrationRef: 'HB-STUDIO-SONARGAON-JAMDANI',
  },
  'Jamalpur Nakshi Stitch Guild': {
    districtName: 'Jamalpur',
    description: 'Women-led embroidery cooperative preserving traditional Bengali running-stitch Nakshi Kantha.',
    registrationRef: 'HB-STUDIO-JAMALPUR-NAKSHI',
  },
  'Bogura Terracotta Workshop': {
    districtName: 'Bogura',
    description: 'Kiln-fired earthenware, terracotta relief plaques, and hand-thrown pottery from northern Bengal.',
    registrationRef: 'HB-STUDIO-BOGURA-TERRACOTTA',
  },
  'Sylhet Shitalpati Collective': {
    districtName: 'Sylhet',
    description: 'Artisans crafting woven bamboo trays, cane baskets, and natural river-reed mats across Sylhet.',
    registrationRef: 'HB-STUDIO-SYLHET-SHITALPATI',
  },
  'Dhamrai Brass & Bell-Metal Guild': {
    districtName: 'Dhaka',
    description: 'Traditional lost-wax brass casters and bell-metal smiths continuing centuries-old Dhamrai craft.',
    registrationRef: 'HB-STUDIO-DHAMRAI-BRASS',
  },
  'Old Dhaka Heritage Artisans': {
    districtName: 'Dhaka',
    description: 'Woodcarvers, folk mask painters, and rickshaw-art studios rooted in Old Dhaka.',
    registrationRef: 'HB-STUDIO-OLD-DHAKA-ARTISANS',
  },
  'Goynar baksho': {
    districtName: 'Dhaka',
    description: 'Independent Bangladeshi jewelry studio crafting traditional copper, filigree, lac, and glass ornaments.',
    registrationRef: 'HB-STUDIO-GOYNAR-BAKSHO',
  },
  "Cox's Bazar Cane & Shell Studio": {
    districtName: "Cox's Bazar",
    description: 'Small-batch leatherwork, woven coastal cane goods, and handcrafted travel accessories.',
    registrationRef: 'HB-STUDIO-COXS-BAZAR-STUDIO',
  },
  'Bandarban Hill Crafts': {
    districtName: 'Bandarban',
    description: 'Folk musical instruments, percussion drums, and hill-region crafts handmade in small batches.',
    registrationRef: 'HB-STUDIO-BANDARBAN-CRAFTS',
  },
};

function toSellerSlug(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const SELLER_RENAMES = {
  'Demo Jamdani Loom House': {
    shopName: 'Sonargaon Jamdani Looms',
    description: 'Family-run pit-loom weaving studio in Narayanganj specializing in fine cotton and half-silk Jamdani.',
  },
  'Demo Nakshi Stitch Guild': {
    shopName: 'Jamalpur Nakshi Stitch Guild',
    description: 'Women-led embroidery cooperative preserving traditional Bengali running-stitch Nakshi Kantha.',
  },
  'Demo Terracotta & Clay Works': {
    shopName: 'Bogura Terracotta Workshop',
    description: 'Kiln-fired earthenware, terracotta relief plaques, and hand-thrown pottery from northern Bengal.',
  },
  'Demo Riverbend Bamboo & Jute': {
    shopName: 'Sylhet Shitalpati Collective',
    description: 'Artisans crafting woven bamboo trays, cane baskets, and natural river-reed mats across Sylhet.',
  },
  'Demo Brass & Metal Foundry': {
    shopName: 'Dhamrai Brass & Bell-Metal Guild',
    description: 'Traditional lost-wax brass casters and bell-metal smiths continuing centuries-old Dhamrai craft.',
  },
  'Demo Woodcraft & Folk Studio': {
    shopName: 'Old Dhaka Heritage Artisans',
    description: 'Woodcarvers, folk mask painters, and rickshaw-art studios rooted in Old Dhaka.',
  },
  'Demo Coastal Leather & Craft': {
    shopName: "Cox's Bazar Cane & Shell Studio",
    description: 'Small-batch leatherwork, woven coastal cane goods, and handcrafted travel accessories.',
  },
  'Demo Hill & Folk Instrument Co.': {
    shopName: 'Bandarban Hill Crafts',
    description: 'Folk musical instruments, percussion drums, and hill-region crafts handmade in small batches.',
  },
};

const CURATED_PRODUCTS = [
  {
    slug: 'sonargaon-cotton-jamdani-saree',
    title: 'Sonargaon Cotton Jamdani Saree',
    categorySlug: 'handloom-traditional-textiles',
    sellerName: 'Sonargaon Jamdani Looms',
    districtName: 'Narayanganj',
    price: 6800,
    stock: 9,
    description: 'Handwoven fine-count cotton Jamdani saree crafted on a traditional pit loom with geometric motifs from Sonargaon.',
    imageFile: 'sonargaon-cotton-jamdani-saree.jpg',
  },
  {
    slug: 'tangail-handloom-cotton-saree',
    title: 'Tangail Handloom Cotton Saree',
    categorySlug: 'handloom-traditional-textiles',
    sellerName: 'Sonargaon Jamdani Looms',
    districtName: 'Tangail',
    price: 3450,
    stock: 14,
    description: 'Breathable Tangail taant cotton saree woven with crisp border patterns suited for warm delta climates.',
    imageFile: 'tangail-handloom-cotton-saree.jpg',
  },
  {
    slug: 'indigo-blue-jamdani-weave-saree',
    title: 'Indigo Blue Jamdani Weave Saree',
    categorySlug: 'handloom-traditional-textiles',
    sellerName: 'Sonargaon Jamdani Looms',
    districtName: 'Narayanganj',
    price: 7900,
    stock: 6,
    description: 'Deep indigo-dyed Jamdani saree featuring crisp star-burst floral motifs inlaid manually during weaving.',
    imageFile: 'indigo-blue-jamdani-weave-saree.jpg',
  },
  {
    slug: 'jamalpur-heirloom-nakshi-kantha',
    title: 'Jamalpur Heirloom Nakshi Kantha',
    categorySlug: 'nakshi-kantha-embroidery',
    sellerName: 'Jamalpur Nakshi Stitch Guild',
    districtName: 'Jamalpur',
    price: 5200,
    stock: 8,
    description: 'Multi-layered cotton bedspread embroidered entirely by hand with traditional lotus and vine running stitches.',
    imageFile: 'jamalpur-heirloom-nakshi-kantha.jpg',
  },
  {
    slug: 'rajshahi-floral-bed-kantha',
    title: 'Rajshahi Floral Bed Kantha',
    categorySlug: 'nakshi-kantha-embroidery',
    sellerName: 'Jamalpur Nakshi Stitch Guild',
    districtName: 'Rajshahi',
    price: 4650,
    stock: 11,
    description: 'Hand-quilted ceremonial bed kantha patterned with symmetrical floral medallions and fine edge binding.',
    imageFile: 'rajshahi-floral-bed-kantha.jpg',
  },
  {
    slug: 'hand-stitched-kantha-runner',
    title: 'Hand-Stitched Kantha Table Runner',
    categorySlug: 'nakshi-kantha-embroidery',
    sellerName: 'Jamalpur Nakshi Stitch Guild',
    districtName: 'Mymensingh',
    price: 1650,
    stock: 19,
    description: 'Compact cotton table runner finished with dense wave stitching and contrasting artisanal border trim.',
    imageFile: 'hand-stitched-kantha-runner.jpg',
  },
  {
    slug: 'terracotta-clay-kalash-set',
    title: 'Terracotta Clay Kalash Trio',
    categorySlug: 'pottery-ceramics',
    sellerName: 'Bogura Terracotta Workshop',
    districtName: 'Bogura',
    price: 1850,
    stock: 15,
    description: 'Set of three wheel-thrown terracotta kalash vessels sun-cured and kiln-fired for rustic interior display.',
    imageFile: 'terracotta-clay-kalash-set.jpg',
  },
  {
    slug: 'wheel-thrown-earthenware-pots',
    title: 'Wheel-Thrown Earthenware Serving Pots',
    categorySlug: 'pottery-ceramics',
    sellerName: 'Bogura Terracotta Workshop',
    districtName: 'Rajshahi',
    price: 1420,
    stock: 17,
    description: 'Hand-shaped alluvial clay pots fired using traditional wood-ash kilns for warm, breathable storage.',
    imageFile: 'wheel-thrown-earthenware-pots.jpg',
  },
  {
    slug: 'sun-dried-clay-water-pitcher',
    title: 'Sun-Dried Clay Water Pitcher',
    categorySlug: 'pottery-ceramics',
    sellerName: 'Bogura Terracotta Workshop',
    districtName: 'Dhaka',
    price: 980,
    stock: 22,
    description: 'Porous unglazed clay pitcher shaped to naturally cool drinking water without electricity.',
    imageFile: 'sun-dried-clay-water-pitcher.jpg',
  },
  {
    slug: 'handwoven-bamboo-winnowing-tray',
    title: 'Handwoven Bamboo Winnowing Tray',
    categorySlug: 'jute-bamboo-cane-crafts',
    sellerName: 'Sylhet Shitalpati Collective',
    districtName: 'Sylhet',
    price: 680,
    stock: 26,
    description: 'Tightly plaited split-bamboo tray edged with double rattan binding for serving or wall styling.',
    imageFile: 'handwoven-bamboo-winnowing-tray.jpg',
  },
  {
    slug: 'artisan-bamboo-utility-basket',
    title: 'Artisan Bamboo Utility Basket',
    categorySlug: 'jute-bamboo-cane-crafts',
    sellerName: 'Sylhet Shitalpati Collective',
    districtName: 'Maulvibazar',
    price: 920,
    stock: 18,
    description: 'Sturdy open-weave bamboo storage basket ideal for kitchen produce, linens, or dry floral arrangements.',
    imageFile: 'artisan-bamboo-utility-basket.jpg',
  },
  {
    slug: 'sylhet-woven-cane-storage-basket',
    title: 'Sylhet Woven Cane Storage Basket',
    categorySlug: 'jute-bamboo-cane-crafts',
    sellerName: 'Sylhet Shitalpati Collective',
    districtName: 'Sylhet',
    price: 1280,
    stock: 13,
    description: 'Natural cane basket crafted with reinforced rim ribs and smooth hand-trimmed joints.',
    imageFile: 'sylhet-woven-cane-storage-basket.jpg',
  },
  {
    slug: 'carved-wooden-folk-wall-mask',
    title: 'Carved Wooden Folk Wall Mask',
    categorySlug: 'woodwork-carving',
    sellerName: 'Old Dhaka Heritage Artisans',
    districtName: 'Dhaka',
    price: 2150,
    stock: 10,
    description: 'Hand-carved and hand-painted wooden mask depicting classical Bengali theatrical motifs in ochre and vermilion.',
    imageFile: 'carved-wooden-folk-wall-mask.jpg',
  },
  {
    slug: 'heritage-carved-wooden-side-table',
    title: 'Heritage Carved Wooden Side Table',
    categorySlug: 'woodwork-carving',
    sellerName: 'Old Dhaka Heritage Artisans',
    districtName: 'Narayanganj',
    price: 8400,
    stock: 4,
    description: 'Solid seasoned hardwood accent table finished with ornate floral relief carving and warm wax polish.',
    imageFile: 'heritage-carved-wooden-side-table.jpg',
  },
  {
    slug: 'hand-carved-ceremonial-mask',
    title: 'Hand-Carved Ceremonial Wood Mask',
    categorySlug: 'woodwork-carving',
    sellerName: 'Old Dhaka Heritage Artisans',
    districtName: 'Dinajpur',
    price: 2650,
    stock: 7,
    description: 'Collector-grade carved wood sculpture featuring deep chiselled contours and matte natural pigment.',
    imageFile: 'hand-carved-ceremonial-mask.jpg',
  },
  {
    slug: 'dhamrai-cast-brass-display-vessel',
    title: 'Dhamrai Cast Brass Display Vessel',
    categorySlug: 'metalwork-brassware',
    sellerName: 'Dhamrai Brass & Bell-Metal Guild',
    districtName: 'Dhaka',
    price: 4950,
    stock: 8,
    description: 'Lost-wax cast brass decorative vessel crafted by generational Dhamrai foundry masters.',
    imageFile: 'dhamrai-cast-brass-display-vessel.jpg',
  },
  {
    slug: 'enameled-brass-heirloom-bowl',
    title: 'Enameled Brass Heirloom Bowl',
    categorySlug: 'metalwork-brassware',
    sellerName: 'Dhamrai Brass & Bell-Metal Guild',
    districtName: 'Dhaka',
    price: 3850,
    stock: 6,
    description: 'Hand-engraved brass centerpiece bowl inlaid with deep cobalt, ivory, and crimson enamelwork.',
    imageFile: 'enameled-brass-heirloom-bowl.jpg',
  },
  {
    slug: 'cast-brass-wall-candle-sconces',
    title: 'Cast Brass Wall Candle Sconces (Pair)',
    categorySlug: 'metalwork-brassware',
    sellerName: 'Dhamrai Brass & Bell-Metal Guild',
    districtName: 'Tangail',
    price: 4200,
    stock: 9,
    description: 'Matched pair of solid brass botanical candle sconces finished with a softly burnished antique patina.',
    imageFile: 'cast-brass-wall-candle-sconces.jpg',
  },
  {
    slug: 'handcrafted-copper-cuff-bracelet',
    title: 'Handcrafted Copper Cuff Bracelet',
    categorySlug: 'traditional-jewelry-accessories',
    sellerName: 'Goynar baksho',
    districtName: 'Dhaka',
    price: 1150,
    stock: 21,
    description: 'Forged open-band copper cuff bracelet shaped and buffed by hand for an organic warm sheen.',
    imageFile: 'handcrafted-copper-cuff-bracelet.jpg',
  },
  {
    slug: 'bengal-filigree-gold-tone-bangles',
    title: 'Bengal Filigree Gold-Tone Bangles',
    categorySlug: 'traditional-jewelry-accessories',
    sellerName: 'Goynar baksho',
    districtName: 'Dhaka',
    price: 2450,
    stock: 15,
    description: 'Pair of delicately twisted filigree-style festive bangles inspired by traditional Old Dhaka goldsmithing.',
    imageFile: 'bengal-filigree-gold-tone-bangles.jpg',
  },
  {
    slug: 'artisan-lac-and-glass-bangle-set',
    title: 'Artisan Lac & Glass Bangle Set',
    categorySlug: 'traditional-jewelry-accessories',
    sellerName: 'Goynar baksho',
    districtName: 'Rajshahi',
    price: 890,
    stock: 28,
    description: 'Curated stack of hand-finished lac and glass bangles in jewel-toned heritage colorways.',
    imageFile: 'artisan-lac-and-glass-bangle-set.jpg',
  },
  {
    slug: 'bengal-patachitra-scroll-painting',
    title: 'Bengal Patachitra Scroll Painting',
    categorySlug: 'folk-art-home-decor',
    sellerName: 'Old Dhaka Heritage Artisans',
    districtName: 'Faridpur',
    price: 2800,
    stock: 11,
    description: 'Narrative folk scroll painted in natural earth tones on primed cotton cloth depicting rural riverine life.',
    imageFile: 'bengal-patachitra-scroll-painting.jpg',
  },
  {
    slug: 'dhaka-rickshaw-art-folk-panel',
    title: 'Dhaka Rickshaw Art Folk Panel',
    categorySlug: 'folk-art-home-decor',
    sellerName: 'Old Dhaka Heritage Artisans',
    districtName: 'Dhaka',
    price: 1950,
    stock: 16,
    description: 'Hand-enamelled decorative wall panel celebrating Dhaka’s vibrant rickshaw painting iconography.',
    imageFile: 'dhaka-rickshaw-art-folk-panel.jpg',
  },
  {
    slug: 'pahela-baishakh-folk-motif-panel',
    title: 'Pahela Baishakh Folk Motif Decor',
    categorySlug: 'folk-art-home-decor',
    sellerName: 'Old Dhaka Heritage Artisans',
    districtName: 'Dhaka',
    price: 2400,
    stock: 12,
    description: 'Colorful handcrafted festive folk motif inspired by Dhaka’s Mangal Shobhajatra spring procession.',
    imageFile: 'pahela-baishakh-folk-motif-panel.jpg',
  },
  {
    slug: 'crimson-hand-stitched-leather-satchel',
    title: 'Crimson Hand-Stitched Leather Satchel',
    categorySlug: 'leather-crafts',
    sellerName: "Cox's Bazar Cane & Shell Studio",
    districtName: 'Dhaka',
    price: 4350,
    stock: 9,
    description: 'Structured full-grain leather satchel with double buckle straps, contrast stitching, and adjustable shoulder belt.',
    imageFile: 'crimson-hand-stitched-leather-satchel.jpg',
  },
  {
    slug: 'artisan-painted-leather-messenger-bag',
    title: 'Artisan Painted Leather Messenger Bag',
    categorySlug: 'leather-crafts',
    sellerName: "Cox's Bazar Cane & Shell Studio",
    districtName: 'Chattogram',
    price: 3900,
    stock: 7,
    description: 'Durable everyday messenger bag combining vegetable-tanned leather trim with bold handcrafted front panel art.',
    imageFile: 'artisan-painted-leather-messenger-bag.jpg',
  },
  {
    slug: 'vintage-brown-leather-document-folio',
    title: 'Vintage Brown Leather Document Folio',
    categorySlug: 'leather-crafts',
    sellerName: "Cox's Bazar Cane & Shell Studio",
    districtName: "Cox's Bazar",
    price: 3250,
    stock: 12,
    description: 'Slim hand-burnished brown leather document case fitted with a brushed metal clasp and reinforced gusset.',
    imageFile: 'vintage-brown-leather-document-folio.jpg',
  },
  {
    slug: 'baul-acoustic-folk-string-set',
    title: 'Baul Acoustic Folk String Set',
    categorySlug: 'traditional-musical-instruments',
    sellerName: 'Bandarban Hill Crafts',
    districtName: 'Kushtia',
    price: 3100,
    stock: 8,
    description: 'Hand-finished acoustic folk instrument inspired by Bengal’s Baul minstrel tradition.',
    imageFile: 'baul-acoustic-folk-string-set.jpg',
  },
  {
    slug: 'classical-pair-tabla-drums',
    title: 'Classical Pair Tabla Drums',
    categorySlug: 'traditional-musical-instruments',
    sellerName: 'Bandarban Hill Crafts',
    districtName: 'Dhaka',
    price: 7400,
    stock: 5,
    description: 'Matched dayan and bayan tabla drums with braided rawhide lacing, tuning blocks, and cushioned base rings.',
    imageFile: 'classical-pair-tabla-drums.jpg',
  },
  {
    slug: 'hand-tuned-folk-dholak-drum',
    title: 'Hand-Tuned Folk Dholak Drum',
    categorySlug: 'traditional-musical-instruments',
    sellerName: 'Bandarban Hill Crafts',
    districtName: 'Bandarban',
    price: 3650,
    stock: 10,
    description: 'Double-headed barrel folk drum carved from seasoned hardwood with tensioned rope tuning.',
    imageFile: 'hand-tuned-folk-dholak-drum.jpg',
  },
  {
    slug: 'artisan-lantern-keepsake-gift-set',
    title: 'Artisan Lantern & Keepsake Gift Set',
    categorySlug: 'artisan-gifts-souvenirs',
    sellerName: 'Sylhet Shitalpati Collective',
    districtName: 'Dhaka',
    price: 2950,
    stock: 14,
    description: 'Hand-finished colored glass table lantern paired with carved wooden keepsake chest for gifting.',
    imageFile: 'artisan-lantern-keepsake-gift-set.jpg',
  },
  {
    slug: 'woven-straw-mat-and-basket-hamper',
    title: 'Woven Straw Mat & Basket Hamper',
    categorySlug: 'artisan-gifts-souvenirs',
    sellerName: 'Sylhet Shitalpati Collective',
    districtName: 'Barishal',
    price: 1750,
    stock: 16,
    description: 'Curated natural-fiber gift hamper featuring hand-braided table mats and miniature woven baskets.',
    imageFile: 'woven-straw-mat-and-basket-hamper.jpg',
  },
  {
    slug: 'hand-painted-pottery-artisan-edition',
    title: 'Potter’s Signature Clay Keepsake Vessel',
    categorySlug: 'artisan-gifts-souvenirs',
    sellerName: 'Bogura Terracotta Workshop',
    districtName: 'Bogura',
    price: 1580,
    stock: 11,
    description: 'Small-batch hand-thrown clay vessel shaped by master village potters and packaged for safe gifting.',
    imageFile: 'hand-painted-pottery-artisan-edition.jpg',
  },
];

async function seedProducts() {
  const productsDir = path.resolve(__dirname, '../../../client/public/images/products');
  if (!fs.existsSync(productsDir)) {
    throw new Error(`Missing product images directory: ${productsDir}`);
  }

  const seenImages = new Set();
  const seenHashes = new Set();
  for (const item of CURATED_PRODUCTS) {
    const absPath = path.join(productsDir, item.imageFile);
    if (!fs.existsSync(absPath)) {
      throw new Error(`Missing image file for ${item.slug}: ${absPath}`);
    }
    if (seenImages.has(item.imageFile)) {
      throw new Error(`Duplicate image filename in catalog: ${item.imageFile}`);
    }
    seenImages.add(item.imageFile);
    const buf = fs.readFileSync(absPath);
    if (buf.length < 5000 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
      throw new Error(`Invalid JPEG image file: ${absPath}`);
    }
    const hash = crypto.createHash('sha256').update(buf).digest('hex');
    if (seenHashes.has(hash)) {
      throw new Error(`Byte-identical duplicate image detected: ${item.imageFile}`);
    }
    seenHashes.add(hash);
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    for (const [oldName, nextInfo] of Object.entries(SELLER_RENAMES)) {
      await connection.query(
        `UPDATE sellers
         SET shop_name = ?, description = ?
         WHERE shop_name = ?`,
        [nextInfo.shopName, nextInfo.description, oldName]
      );
    }

    const [categories] = await connection.query(`SELECT id, slug FROM product_categories`);
    const categoryBySlug = new Map(categories.map((c) => [c.slug, c.id]));

    const [districts] = await connection.query(`SELECT id, name FROM districts`);
    const districtByName = new Map(districts.map((d) => [d.name.toLowerCase(), d.id]));

    const [roles] = await connection.query(`SELECT id, role_code FROM roles`);
    const roleByCode = new Map(roles.map((r) => [r.role_code, r.id]));

    const [existingSellers] = await connection.query(`SELECT id, shop_name FROM sellers`);
    const sellerByName = new Map(existingSellers.map((s) => [s.shop_name, s.id]));

    const requiredSellerNames = [...new Set(CURATED_PRODUCTS.map((item) => item.sellerName))];
    let createdSellers = 0;

    for (const shopName of requiredSellerNames) {
      if (sellerByName.has(shopName)) {
        continue;
      }

      const sellerRoleId = roleByCode.get('SELLER');
      if (!sellerRoleId) {
        throw new Error('Missing role_code SELLER in roles table');
      }
      const userRoleId = roleByCode.get('REGISTERED_USER');

      const profile = SELLER_PROFILES[shopName];
      const fallbackItem = CURATED_PRODUCTS.find((item) => item.sellerName === shopName);
      const targetDistrictName = profile?.districtName || fallbackItem?.districtName;
      const originDistrictId = districtByName.get(String(targetDistrictName || '').toLowerCase());
      if (!originDistrictId) {
        throw new Error(`Missing district for seller ${shopName}: ${targetDistrictName}`);
      }

      const slug = toSellerSlug(shopName);
      const email = `${slug}@heritagebd.example`;
      const [userRows] = await connection.query(
        `SELECT id FROM users WHERE email = ? LIMIT 1`,
        [email]
      );

      let userId;
      if (userRows.length > 0) {
        userId = userRows[0].id;
      } else {
        const passwordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 12);
        const [userResult] = await connection.query(
          `INSERT INTO users (full_name, email, password_hash, account_status)
           VALUES (?, ?, ?, 'ACTIVE')`,
          [shopName, email, passwordHash]
        );
        userId = userResult.insertId;
      }

      if (userRoleId) {
        await connection.query(
          `INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`,
          [userId, userRoleId]
        );
      }
      await connection.query(
        `INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`,
        [userId, sellerRoleId]
      );

      const description =
        profile?.description ||
        `Independent artisan studio curating handcrafted ${shopName} pieces.`;
      const [sellerResult] = await connection.query(
        `INSERT INTO sellers (user_id, shop_name, origin_district_id, description, is_approved, is_active)
         VALUES (?, ?, ?, ?, 1, 1)`,
        [userId, shopName, originDistrictId, description]
      );
      const sellerId = sellerResult.insertId;

      const registrationRef =
        profile?.registrationRef || `HB-STUDIO-${slug.toUpperCase().slice(0, 64)}`;
      await connection.query(
        `INSERT INTO seller_verification (seller_id, business_registration_ref, notes, status, reviewed_at)
         VALUES (?, ?, ?, 'APPROVED', CURRENT_TIMESTAMP)`,
        [sellerId, registrationRef, 'Provisioned by curated product catalog seed.']
      );

      sellerByName.set(shopName, sellerId);
      createdSellers += 1;
    }

    await connection.query(`UPDATE products SET is_published = 0`);

    let inserted = 0;
    let updated = 0;

    for (const item of CURATED_PRODUCTS) {
      const categoryId = categoryBySlug.get(item.categorySlug);
      if (!categoryId) {
        throw new Error(`Missing category slug in DB: ${item.categorySlug}`);
      }
      const sellerId = sellerByName.get(item.sellerName);
      if (!sellerId) {
        throw new Error(`Missing seller shop_name in DB: ${item.sellerName}`);
      }
      const districtId = districtByName.get(item.districtName.toLowerCase());
      if (!districtId) {
        throw new Error(`Missing district in DB: ${item.districtName}`);
      }

      const imageUrl = `/images/products/${item.imageFile}`;
      const [existingRows] = await connection.query(
        `SELECT id FROM products WHERE slug = ? LIMIT 1`,
        [item.slug]
      );

      let productId;
      if (existingRows.length > 0) {
        productId = existingRows[0].id;
        await connection.query(
          `UPDATE products
           SET seller_id = ?, category_id = ?, district_id = ?, title = ?, description = ?, price = ?, stock_quantity = ?, is_published = 1
           WHERE id = ?`,
          [sellerId, categoryId, districtId, item.title, item.description, item.price, item.stock, productId]
        );
        updated += 1;
      } else {
        const [result] = await connection.query(
          `INSERT INTO products (seller_id, category_id, district_id, title, slug, description, price, stock_quantity, is_published)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [sellerId, categoryId, districtId, item.title, item.slug, item.description, item.price, item.stock]
        );
        productId = result.insertId;
        inserted += 1;
      }

      await connection.query(`DELETE FROM product_images WHERE product_id = ?`, [productId]);
      await connection.query(
        `INSERT INTO product_images (product_id, image_url, is_primary)
         VALUES (?, ?, 1)`,
        [productId, imageUrl]
      );
    }

    const [[verification]] = await connection.query(
      `SELECT COUNT(DISTINCT p.id) AS total_published_products,
              COUNT(DISTINCT CASE WHEN pi.is_primary = 1 THEN p.id END) AS products_with_primary_image,
              COUNT(CASE WHEN pi.is_primary = 1 THEN 1 END) AS total_primary_images,
              COUNT(DISTINCT CASE WHEN pi.is_primary = 1 THEN pi.image_url END) AS distinct_image_urls,
              COUNT(DISTINCT p.category_id) AS categories_covered
       FROM products p
       LEFT JOIN product_images pi ON pi.product_id = p.id
       WHERE p.is_published = 1`
    );

    const [[demoCheck]] = await connection.query(
      `SELECT COUNT(DISTINCT s.id) AS demo_sellers
       FROM products p
       INNER JOIN sellers s ON s.id = p.seller_id
       WHERE p.is_published = 1 AND LOWER(s.shop_name) LIKE '%demo%'`
    );

    if (
      verification.total_published_products !== verification.products_with_primary_image ||
      verification.total_primary_images !== verification.distinct_image_urls ||
      demoCheck.demo_sellers > 0
    ) {
      throw new Error(
        `Uniqueness check failed: ${JSON.stringify({ ...verification, demo_sellers: demoCheck.demo_sellers })}`
      );
    }

    await connection.commit();
    console.log(
      `Curated catalog synced: ${createdSellers} sellers created, ${inserted} inserted, ${updated} updated | published=${verification.total_published_products}, primary_images=${verification.total_primary_images}, distinct_urls=${verification.distinct_image_urls}, categories=${verification.categories_covered}, demo_sellers=${demoCheck.demo_sellers}.`
    );
  } catch (error) {
    await connection.rollback();
    console.error('Product seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

seedProducts();
