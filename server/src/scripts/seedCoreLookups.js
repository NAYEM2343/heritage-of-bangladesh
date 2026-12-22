const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const pool = require('../config/db');

const ROOT_DIR = path.resolve(__dirname, '../../..');
const DISTRICT_MAPPING_PATH = path.join(ROOT_DIR, 'client/public/geo/district-mapping.json');
const LEGACY_DISTRICTS_SQL_PATH = path.join(ROOT_DIR, 'database/seed/02_districts.sql');
const DESTINATIONS_DATASET_PATH = path.join(ROOT_DIR, 'database/seed/destinations_dataset.json');

const ROLES = [
  {
    role_code: 'REGISTERED_USER',
    role_name: 'Registered User',
    description: 'Standard authenticated member with community, cart, order, and application access.',
  },
  {
    role_code: 'GUIDE',
    role_name: 'Verified Guide',
    description: 'Verified local heritage guide who can manage a public guide profile.',
  },
  {
    role_code: 'SELLER',
    role_name: 'Approved Seller',
    description: 'Approved artisan marketplace seller who can manage products and orders.',
  },
  {
    role_code: 'ADMIN',
    role_name: 'Administrator',
    description: 'Platform administrator with moderation, verification, heritage, and order oversight.',
  },
];

const DIVISIONS = [
  { id: 1, name: 'Dhaka', slug: 'dhaka', latitude: 23.810332, longitude: 90.412518 },
  { id: 2, name: 'Chattogram', slug: 'chattogram', latitude: 22.356851, longitude: 91.783182 },
  { id: 3, name: 'Rajshahi', slug: 'rajshahi', latitude: 24.374515, longitude: 88.604166 },
  { id: 4, name: 'Khulna', slug: 'khulna', latitude: 22.845641, longitude: 89.540328 },
  { id: 5, name: 'Sylhet', slug: 'sylhet', latitude: 24.894929, longitude: 91.868706 },
  { id: 6, name: 'Barishal', slug: 'barishal', latitude: 22.701002, longitude: 90.353451 },
  { id: 7, name: 'Rangpur', slug: 'rangpur', latitude: 25.743892, longitude: 89.275227 },
  { id: 8, name: 'Mymensingh', slug: 'mymensingh', latitude: 24.747149, longitude: 90.420273 },
];

const HERITAGE_CATEGORIES = [
  { name: 'History', slug: 'history', description: 'Historical events, dynasties, and archival heritage.', sort_order: 1 },
  { name: 'Geography', slug: 'geography', description: 'Rivers, wetlands, hills, forests, and natural landscapes.', sort_order: 2 },
  { name: 'Agriculture', slug: 'agriculture', description: 'Traditional cultivation systems and agrarian practices.', sort_order: 3 },
  { name: 'Fruits', slug: 'fruits', description: 'Indigenous and GI-recognized regional fruits.', sort_order: 4 },
  { name: 'Flowers', slug: 'flowers', description: 'Native flora and culturally significant blossoms.', sort_order: 5 },
  { name: 'Traditional Food', slug: 'traditional-food', description: 'Regional cuisines, sweets, and culinary heritage.', sort_order: 6 },
  { name: 'Culture', slug: 'culture', description: 'Festivals, rituals, social traditions, and living culture.', sort_order: 7 },
  { name: 'Folk Music', slug: 'folk-music', description: 'Regional musical lineages, instruments, and mystic traditions.', sort_order: 8 },
  { name: 'Arts & Crafts', slug: 'arts-and-crafts', description: 'Handloom weaving, embroidery, metalwork, and folk art.', sort_order: 9 },
  { name: 'Landmarks', slug: 'landmarks', description: 'Architectural monuments, mosques, temples, forts, and palaces.', sort_order: 10 },
];

const PAYMENT_METHODS = [
  { code: 'COD', display_name: 'Cash on Delivery', is_active: 1 },
  { code: 'BKASH', display_name: 'bKash', is_active: 1 },
  { code: 'NAGAD', display_name: 'Nagad', is_active: 1 },
  { code: 'SSLCOMMERZ', display_name: 'SSLCommerz Card / Bank', is_active: 1 },
];

function slugifyName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeLookupName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z]/g, '');
}

function loadDistrictCoordsByName() {
  const coords = new Map();
  if (!fs.existsSync(LEGACY_DISTRICTS_SQL_PATH)) return coords;

  const sql = fs.readFileSync(LEGACY_DISTRICTS_SQL_PATH, 'utf8');
  const rowPattern = /\(\s*\d+\s*,\s*\d+\s*,\s*'((?:''|[^'])+)'\s*,\s*'[^']*'\s*,\s*'[^']*'\s*,\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*\)/g;
  for (const match of sql.matchAll(rowPattern)) {
    const rawName = match[1].replace(/''/g, "'");
    const entry = {
      latitude: Number(match[2]),
      longitude: Number(match[3]),
    };
    coords.set(normalizeLookupName(rawName), entry);
  }

  coords.set('jhalokathi', coords.get('jhalokati'));
  coords.set('maulvibazar', coords.get('moulvibazar'));
  coords.set('netrokona', coords.get('netrakona') || coords.get('netrokona'));
  coords.set('chapainawabganj', coords.get('chapainababganj') || coords.get('chapainawabganj'));
  return coords;
}

function loadCanonicalDistricts() {
  const raw = fs.readFileSync(DISTRICT_MAPPING_PATH, 'utf8').replace(/^\uFEFF/, '');
  const entries = JSON.parse(raw);
  const divisionIdByName = new Map(DIVISIONS.map((d) => [d.name, d.id]));
  const coordsByName = loadDistrictCoordsByName();

  return entries
    .map((item) => {
      const divisionId = divisionIdByName.get(item.GeoDivision);
      if (!divisionId) {
        throw new Error(`Unknown division "${item.GeoDivision}" for district "${item.DatabaseName}"`);
      }
      const coord =
        coordsByName.get(normalizeLookupName(item.DatabaseName)) ||
        coordsByName.get(normalizeLookupName(item.GeoJSONName)) ||
        { latitude: null, longitude: null };
      return {
        id: Number(item.DatabaseID),
        division_id: divisionId,
        name: String(item.DatabaseName).trim(),
        slug: slugifyName(item.DatabaseName),
        latitude: coord.latitude ?? null,
        longitude: coord.longitude ?? null,
      };
    })
    .sort((a, b) => a.id - b.id);
}

function loadDestinationCategories() {
  const dataset = JSON.parse(fs.readFileSync(DESTINATIONS_DATASET_PATH, 'utf8'));
  return Array.isArray(dataset.categories) ? dataset.categories : [];
}

async function seedCoreLookups(connection) {
  const districts = loadCanonicalDistricts();
  const destinationCategories = loadDestinationCategories();

  for (const role of ROLES) {
    await connection.query(
      `INSERT INTO roles (role_code, role_name, description)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         role_name = VALUES(role_name),
         description = VALUES(description)`,
      [role.role_code, role.role_name, role.description]
    );
  }

  for (const div of DIVISIONS) {
    await connection.query(
      `INSERT INTO divisions (id, name, slug, latitude, longitude)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         slug = VALUES(slug),
         latitude = VALUES(latitude),
         longitude = VALUES(longitude)`,
      [div.id, div.name, div.slug, div.latitude, div.longitude]
    );
  }

  for (const dist of districts) {
    await connection.query(
      `INSERT INTO districts (id, division_id, name, slug, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         division_id = VALUES(division_id),
         name = VALUES(name),
         slug = VALUES(slug),
         latitude = COALESCE(districts.latitude, VALUES(latitude)),
         longitude = COALESCE(districts.longitude, VALUES(longitude))`,
      [dist.id, dist.division_id, dist.name, dist.slug, dist.latitude, dist.longitude]
    );
  }

  for (const cat of HERITAGE_CATEGORIES) {
    await connection.query(
      `INSERT INTO heritage_categories (name, slug, description, sort_order)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         description = VALUES(description),
         sort_order = VALUES(sort_order)`,
      [cat.name, cat.slug, cat.description, cat.sort_order]
    );
  }

  for (const cat of destinationCategories) {
    await connection.query(
      `INSERT INTO destination_categories (name, slug)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name)`,
      [cat.name, cat.slug]
    );
  }

  for (const method of PAYMENT_METHODS) {
    await connection.query(
      `INSERT INTO payment_methods (code, display_name, is_active)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         display_name = VALUES(display_name),
         is_active = VALUES(is_active)`,
      [method.code, method.display_name, method.is_active]
    );
  }

  return {
    roles: ROLES.length,
    divisions: DIVISIONS.length,
    districts: districts.length,
    heritageCategories: HERITAGE_CATEGORIES.length,
    destinationCategories: destinationCategories.length,
    paymentMethods: PAYMENT_METHODS.length,
  };
}

async function main() {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const summary = await seedCoreLookups(connection);
    await connection.commit();
    console.log('Core lookup seed complete:', JSON.stringify(summary));
  } catch (error) {
    await connection.rollback();
    console.error('Core lookup seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  ROLES,
  DIVISIONS,
  HERITAGE_CATEGORIES,
  PAYMENT_METHODS,
  loadCanonicalDistricts,
  seedCoreLookups,
};
