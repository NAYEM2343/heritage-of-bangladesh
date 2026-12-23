const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const GUIDES_DATA = [
  {
    fullName: 'Tanvir Ahmed Chowdhury',
    email: 'tanvir.chowdhury@bengalguides.org',
    phone: '+8801711204501',
    primaryDistrict: ['Dhaka'],
    coveredDistricts: [['Dhaka'], ['Narayanganj'], ['Munshiganj']],
    languages: 'Bangla, English, Hindi',
    experienceYears: 9,
    dailyRate: 4500.0,
    bio: 'Licensed Old Dhaka heritage researcher specializing in Mughal fortifications, riverfront architecture, and Panam City walking tours.',
    documentReference: 'BTB-REG-2017-DHA-0412',
    specialties: [
      { district: ['Dhaka'], specialty: 'Mughal Architecture' },
      { district: ['Dhaka'], specialty: 'Old Dhaka Heritage Walks' },
      { district: ['Narayanganj'], specialty: 'Panam City & Sonargaon' },
      { district: ['Munshiganj'], specialty: 'Idrakpur Fort & Bikrampur' },
    ],
  },
  {
    fullName: 'Farhana Yasmin Rahman',
    email: 'farhana.rahman@bengalguides.org',
    phone: '+8801711204502',
    primaryDistrict: ['Bogura', 'Bogra'],
    coveredDistricts: [['Bogura', 'Bogra'], ['Naogaon'], ['Rajshahi']],
    languages: 'Bangla, English',
    experienceYears: 7,
    dailyRate: 4000.0,
    bio: 'Archaeology graduate guiding deep-dive tours across ancient Pundranagara, Somapura Mahavihara, and the terracotta temple clusters of Puthia.',
    documentReference: 'BTB-REG-2019-RAJ-0284',
    specialties: [
      { district: ['Bogura', 'Bogra'], specialty: 'Mahasthangarh Archaeology' },
      { district: ['Naogaon'], specialty: 'Paharpur Buddhist Vihara' },
      { district: ['Rajshahi'], specialty: 'Puthia Temple Complex' },
    ],
  },
  {
    fullName: 'Mahmudul Hasan Talukder',
    email: 'mahmudul.talukder@bengalguides.org',
    phone: '+8801711204503',
    primaryDistrict: ['Sylhet'],
    coveredDistricts: [['Sylhet'], ['Maulvibazar', 'Moulvibazar'], ['Sunamganj']],
    languages: 'Bangla, English, Sylheti',
    experienceYears: 11,
    dailyRate: 4800.0,
    bio: 'Senior northeast region specialist leading curated itineraries through historic tea gardens, Sufi heritage shrines, and seasonal haor wetlands.',
    documentReference: 'BTB-REG-2015-SYL-0119',
    specialties: [
      { district: ['Maulvibazar', 'Moulvibazar'], specialty: 'Tea Estate Heritage' },
      { district: ['Sylhet'], specialty: 'Sufi Shrines & Mosques' },
      { district: ['Sunamganj'], specialty: 'Tanguar Haor & Ratargul' },
    ],
  },
  {
    fullName: 'Nusrat Jahan Kabir',
    email: 'nusrat.kabir@bengalguides.org',
    phone: '+8801711204504',
    primaryDistrict: ['Bagerhat'],
    coveredDistricts: [['Bagerhat'], ['Khulna'], ['Satkhira']],
    languages: 'Bangla, English, French',
    experienceYears: 8,
    dailyRate: 5200.0,
    bio: "Cultural historian and multilingual guide focused on Khan Jahan Ali's UNESCO Mosque City of Bagerhat and responsible Sundarbans eco-heritage routes.",
    documentReference: 'BTB-REG-2018-KHU-0336',
    specialties: [
      { district: ['Bagerhat'], specialty: 'UNESCO Mosque City of Bagerhat' },
      { district: ['Bagerhat'], specialty: 'Sultanate Brick Architecture' },
      { district: ['Khulna'], specialty: 'Sundarbans Eco-Heritage' },
      { district: ['Satkhira'], specialty: 'Sixty-Dome Corridor & Sundarbans' },
    ],
  },
  {
    fullName: 'Sajjad Hossain Marma',
    email: 'sajjad.marma@bengalguides.org',
    phone: '+8801711204505',
    primaryDistrict: ['Chattogram', 'Chittagong'],
    coveredDistricts: [['Chattogram', 'Chittagong'], ['Bandarban'], ["Cox's Bazar", 'Coxs Bazar']],
    languages: 'Bangla, English, Marma',
    experienceYears: 10,
    dailyRate: 5000.0,
    bio: 'Regional cultural liaison guiding respectful community visits in the Chittagong Hill Tracts alongside colonial port landmarks and ancient monasteries.',
    documentReference: 'BTB-REG-2016-CTG-0205',
    specialties: [
      { district: ['Bandarban'], specialty: 'Hill Tracts Indigenous Heritage' },
      { district: ['Chattogram', 'Chittagong'], specialty: 'Maritime Chattogram' },
      { district: ["Cox's Bazar", 'Coxs Bazar'], specialty: 'Buddhist Viharas' },
    ],
  },
  {
    fullName: 'Shafiqul Islam Mondal',
    email: 'shafiqul.mondal@bengalguides.org',
    phone: '+8801711204506',
    primaryDistrict: ['Dinajpur'],
    coveredDistricts: [['Dinajpur'], ['Rangpur'], ['Lalmonirhat']],
    languages: 'Bangla, English',
    experienceYears: 6,
    dailyRate: 3500.0,
    bio: "Northern Bengal heritage storyteller focused on Kantajew Temple's terracotta narrative panels, Tajhat Zamindar Palace, and traditional folk craft villages.",
    documentReference: 'BTB-REG-2020-RNG-0478',
    specialties: [
      { district: ['Dinajpur'], specialty: 'Kantajew Terracotta Narratives' },
      { district: ['Rangpur'], specialty: 'Tajhat Zamindar Palace' },
      { district: ['Lalmonirhat'], specialty: 'North Bengal Folk Crafts' },
    ],
  },
  {
    fullName: 'Mehnaz Akter Bhuiyan',
    email: 'mehnaz.bhuiyan@bengalguides.org',
    phone: '+8801711204507',
    primaryDistrict: ['Barishal', 'Barisal'],
    coveredDistricts: [['Barishal', 'Barisal'], ['Pirojpur'], ['Jhalokathi', 'Jhalokati']],
    languages: 'Bangla, English',
    experienceYears: 5,
    dailyRate: 3200.0,
    bio: "Riverine heritage guide hosting small-group boat journeys through Barishal's floating markets, historic zamindar estates, and deltaic mosques.",
    documentReference: 'BTB-REG-2021-BAR-0519',
    specialties: [
      { district: ['Jhalokathi', 'Jhalokati'], specialty: 'Floating Backwater Markets' },
      { district: ['Barishal', 'Barisal'], specialty: 'Guthia Mosque & Estates' },
      { district: ['Pirojpur'], specialty: 'Riverine Delta Culture' },
    ],
  },
  {
    fullName: 'Kamrul Hasan Miah',
    email: 'kamrul.miah@bengalguides.org',
    phone: '+8801711204508',
    primaryDistrict: ['Mymensingh'],
    coveredDistricts: [['Mymensingh'], ['Netrokona'], ['Kishoreganj']],
    languages: 'Bangla, English',
    experienceYears: 7,
    dailyRate: 3600.0,
    bio: 'Local archivist guiding literary and architectural trails through Shashi Lodge, Muktagacha, and the ceramic hills of Birisiri.',
    documentReference: 'BTB-REG-2019-MYM-0312',
    specialties: [
      { district: ['Mymensingh'], specialty: 'Shashi Lodge & Muktagacha' },
      { district: ['Netrokona'], specialty: 'Birisiri & Garo Hills' },
      { district: ['Kishoreganj'], specialty: 'Mymensingh Folk Ballads' },
    ],
  },
];

function normalizeKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function resolveDistrictId(districtMap, aliases) {
  for (const candidate of aliases) {
    const key = normalizeKey(candidate);
    if (districtMap.has(key)) return districtMap.get(key);
  }
  throw new Error(`District not found for aliases: ${aliases.join(', ')}`);
}

function getUpcomingDates(count, offsetStart) {
  const dates = [];
  const base = new Date();
  base.setUTCHours(0, 0, 0, 0);
  for (let i = 0; i < count; i += 1) {
    const next = new Date(base);
    next.setUTCDate(base.getUTCDate() + offsetStart + i * 2);
    dates.push(next.toISOString().slice(0, 10));
  }
  return dates;
}

async function seedGuides() {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [roleRows] = await connection.query(
      'SELECT id, role_code FROM roles WHERE role_code IN (?, ?)',
      ['REGISTERED_USER', 'GUIDE']
    );
    const roleMap = new Map(roleRows.map((r) => [r.role_code, r.id]));
    const registeredRoleId = roleMap.get('REGISTERED_USER');
    const guideRoleId = roleMap.get('GUIDE');
    if (!registeredRoleId || !guideRoleId) {
      throw new Error('Required roles REGISTERED_USER and GUIDE must exist before seeding guides.');
    }

    const [districtRows] = await connection.query('SELECT id, name, slug FROM districts');
    const districtMap = new Map();
    for (const row of districtRows) {
      districtMap.set(normalizeKey(row.name), row.id);
      if (row.slug) districtMap.set(normalizeKey(row.slug), row.id);
    }

    let createdCount = 0;
    let updatedCount = 0;

    for (let idx = 0; idx < GUIDES_DATA.length; idx += 1) {
      const entry = GUIDES_DATA[idx];
      const primaryDistrictId = resolveDistrictId(districtMap, entry.primaryDistrict);
      const email = entry.email.trim().toLowerCase();

      const [existingUsers] = await connection.query(
        'SELECT id FROM users WHERE email = ? LIMIT 1',
        [email]
      );

      let userId;
      if (existingUsers.length > 0) {
        userId = existingUsers[0].id;
        await connection.query(
          `UPDATE users
           SET full_name = ?, phone = ?, account_status = 'ACTIVE'
           WHERE id = ?`,
          [entry.fullName, entry.phone, userId]
        );
        updatedCount += 1;
      } else {
        const rawSecret = crypto.randomBytes(24).toString('base64url');
        const passwordHash = await bcrypt.hash(rawSecret, 12);
        const [insertUser] = await connection.query(
          `INSERT INTO users (full_name, email, phone, password_hash, account_status)
           VALUES (?, ?, ?, ?, 'ACTIVE')`,
          [entry.fullName, email, entry.phone, passwordHash]
        );
        userId = insertUser.insertId;
        createdCount += 1;
      }

      await connection.query(
        `INSERT INTO user_profiles (user_id, bio, home_district_id)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE bio = VALUES(bio), home_district_id = VALUES(home_district_id)`,
        [userId, entry.bio, primaryDistrictId]
      );

      await connection.query(
        `INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?), (?, ?)`,
        [userId, registeredRoleId, userId, guideRoleId]
      );

      const [existingGuides] = await connection.query(
        'SELECT id FROM guides WHERE user_id = ? LIMIT 1',
        [userId]
      );

      let guideId;
      if (existingGuides.length > 0) {
        guideId = existingGuides[0].id;
        await connection.query(
          `UPDATE guides
           SET primary_district_id = ?, bio = ?, languages = ?, experience_years = ?,
               daily_rate = ?, is_verified = 1, is_active = 1
           WHERE id = ?`,
          [
            primaryDistrictId,
            entry.bio,
            entry.languages,
            entry.experienceYears,
            entry.dailyRate.toFixed(2),
            guideId,
          ]
        );
      } else {
        const [insertGuide] = await connection.query(
          `INSERT INTO guides (user_id, primary_district_id, bio, languages, experience_years, daily_rate, is_verified, is_active)
           VALUES (?, ?, ?, ?, ?, ?, 1, 1)`,
          [
            userId,
            primaryDistrictId,
            entry.bio,
            entry.languages,
            entry.experienceYears,
            entry.dailyRate.toFixed(2),
          ]
        );
        guideId = insertGuide.insertId;
      }

      const [existingVerif] = await connection.query(
        'SELECT id FROM guide_verification WHERE guide_id = ? LIMIT 1',
        [guideId]
      );
      if (existingVerif.length > 0) {
        await connection.query(
          `UPDATE guide_verification
           SET document_reference = ?, notes = ?, status = 'APPROVED', reviewed_at = COALESCE(reviewed_at, NOW())
           WHERE id = ?`,
          [
            entry.documentReference,
            'Regional guide credentials verified and approved.',
            existingVerif[0].id,
          ]
        );
      } else {
        await connection.query(
          `INSERT INTO guide_verification (guide_id, document_reference, notes, status, reviewed_at)
           VALUES (?, ?, ?, 'APPROVED', NOW())`,
          [
            guideId,
            entry.documentReference,
            'Regional guide credentials verified and approved.',
          ]
        );
      }

      for (const spec of entry.specialties) {
        const districtId = resolveDistrictId(districtMap, spec.district);
        const [existingExp] = await connection.query(
          `SELECT id FROM guide_expertise WHERE guide_id = ? AND district_id = ? AND specialty = ? LIMIT 1`,
          [guideId, districtId, spec.specialty]
        );
        if (existingExp.length === 0) {
          await connection.query(
            `INSERT INTO guide_expertise (guide_id, district_id, specialty) VALUES (?, ?, ?)`,
            [guideId, districtId, spec.specialty]
          );
        }
      }

      const dates = getUpcomingDates(7, 1 + (idx % 3));
      for (const dateStr of dates) {
        await connection.query(
          `INSERT IGNORE INTO guide_availability (guide_id, available_date, is_booked)
           VALUES (?, ?, 0)`,
          [guideId, dateStr]
        );
      }
    }

    await connection.commit();
    console.log(
      `Verified guides seed complete: ${createdCount} created, ${updatedCount} updated (${GUIDES_DATA.length} total).`
    );
  } catch (error) {
    await connection.rollback();
    console.error('Guide seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

seedGuides();
