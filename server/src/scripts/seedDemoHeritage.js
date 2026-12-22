const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const pool = require('../config/db');

const DEMO_HERITAGE_RECORDS = [
  {
    districtSlug: 'bagerhat',
    categorySlug: 'landmarks',
    title: 'Sixty Dome Mosque (Shat Gambuj Masjid)',
    summary: 'Fifteenth-century Sultanate mosque in Bagerhat and a UNESCO World Heritage Site.',
    details:
      'Built by Ulugh Khan Jahan Ali in the mid-15th century, the Sixty Dome Mosque is the largest historic mosque from the Bengal Sultanate period. Constructed with terracotta brickwork, it features 77 squat domes over its prayer hall and 60 stone pillars supporting pointed arches.',
    specialty_tag: 'UNESCO World Heritage Site',
    attributes_json: {
      era: '15th Century (Bengal Sultanate)',
      built_by: 'Khan Jahan Ali',
      total_domes: 77,
      unesco_listed: true
    },
    status: 'Published',
    image: {
      image_url: '/images/heritage/sixty-dome-mosque-shat-gambuj-masjid.jpg',
      caption: 'Sixty Dome Mosque in Bagerhat',
      is_primary: 1
    }
  },
  {
    districtSlug: 'dhaka',
    categorySlug: 'history',
    title: 'Lalbagh Fort',
    summary: 'Incomplete 17th-century Mughal fort complex overlooking the Buriganga River in Old Dhaka.',
    details:
      'Started in 1678 by Prince Muhammad Azam and later overseen by Subahdar Shaista Khan, Lalbagh Fort preserves Mughal garden layouts, the Diwan-i-Aam audience hall and hammam, the three-domed Lalbagh Mosque, and the marble-clad Tomb of Bibi Pari.',
    specialty_tag: 'Mughal Architecture',
    attributes_json: {
      era: '17th Century (Mughal)',
      construction_started: 1678,
      key_monuments: ['Tomb of Bibi Pari', 'Diwan-i-Aam', 'Lalbagh Mosque']
    },
    status: 'Published',
    image: {
      image_url: '/images/heritage/lalbagh-fort.jpg',
      caption: 'Lalbagh Fort courtyard and Tomb of Bibi Pari',
      is_primary: 1
    }
  },
  {
    districtSlug: 'narayanganj',
    categorySlug: 'arts-and-crafts',
    title: 'Jamdani Weaving of Sonargaon',
    summary: 'Traditional handloom muslin weaving recognized by UNESCO as Intangible Cultural Heritage.',
    details:
      'Centered along the Shitalakshya River in Narayanganj, Jamdani is a fine discontinuous supplementary weft technique descended from historic Dhaka muslin. Artisans weave intricate geometric and floral motifs directly onto the loom without mechanical jacquards.',
    specialty_tag: 'GI Product & UNESCO ICH',
    attributes_json: {
      craft_type: 'Handloom Muslin',
      unesco_ich_year: 2013,
      region_hub: 'Sonargaon & Rupganj'
    },
    status: 'Published',
    image: {
      image_url: '/images/heritage/jamdani-weaving-of-sonargaon.jpg',
      caption: 'Artisan weaving traditional Jamdani saree on a pit loom',
      is_primary: 1
    }
  },
  {
    districtSlug: 'bogura',
    categorySlug: 'traditional-food',
    title: 'Bogura Doi (Traditional Sweet Yogurt)',
    summary: 'Caramelized slow-set yogurt crafted in earthen pots, famous across Bangladesh.',
    details:
      'Bogura Doi is prepared by slowly reducing full-cream milk in wide pans before fermenting it inside porous clay pots wrapped to hold steady warmth. The process yields a dense, lightly caramelized curd celebrated at festivals and family gatherings.',
    specialty_tag: 'Geographical Indication Food',
    attributes_json: {
      vessel: 'Porous Clay Pot (Hari)',
      flavor_profile: 'Caramelized & Creamy',
      origin_region: 'Sherpur & Bogura Sadar'
    },
    status: 'Published',
    image: {
      image_url: '/images/heritage/bogura-doi-traditional-sweet-yogurt.jpg',
      caption: 'Traditional Bogura Doi served in clay pots',
      is_primary: 1
    }
  },
  {
    districtSlug: 'kushtia',
    categorySlug: 'folk-music',
    title: 'Lalon Shah Akhra & Baul Tradition',
    summary: 'Spiritual shrine and living center of Baul mystic folk music in Chheuria, Kushtia.',
    details:
      'Located in Kumarkhali upazila of Kushtia, the Akhra of Fakir Lalon Shah preserves his samadhi and hosts seasonal gatherings of Baul minstrels. Accompanied by ektara and dotara, Baul songs express humanism and spiritual reflection beyond sectarian divides.',
    specialty_tag: 'Baul Mystic Heritage',
    attributes_json: {
      instruments: ['Ektara', 'Dotara', 'Duggi'],
      founder: 'Fakir Lalon Shah',
      annual_gatherings: ['Dol Purnima', 'Lalon Smaranotsab']
    },
    status: 'Published',
    image: {
      image_url: '/images/heritage/lalon-shah-akhra-baul-tradition.jpg',
      caption: 'Lalon Shah Akhra in Chheuria, Kushtia',
      is_primary: 1
    }
  }
];

/**
 * Repeatable demo heritage seeder against live heritage_records and heritage_images.
 */
async function seedDemoHeritage(connection) {
  const [districts] = await connection.query('SELECT id, slug FROM districts');
  const [categories] = await connection.query('SELECT id, slug FROM heritage_categories');

  const districtBySlug = new Map(districts.map((d) => [d.slug, d.id]));
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  // Attach an existing ADMIN user ID as created_by if available (otherwise null)
  const [adminRows] = await connection.query(
    `SELECT u.id
     FROM users u
     JOIN user_roles ur ON ur.user_id = u.id
     JOIN roles r ON r.id = ur.role_id
     WHERE r.role_code = 'ADMIN'
     ORDER BY u.id ASC
     LIMIT 1`
  );
  const createdBy = adminRows.length > 0 ? adminRows[0].id : null;

  let insertedRecords = 0;
  let skippedRecords = 0;
  let insertedImages = 0;

  for (const item of DEMO_HERITAGE_RECORDS) {
    const districtId = districtBySlug.get(item.districtSlug);
    const categoryId = categoryBySlug.get(item.categorySlug);

    if (!districtId) {
      throw new Error(`District slug not found: ${item.districtSlug}`);
    }
    if (!categoryId) {
      throw new Error(`Category slug not found: ${item.categorySlug}`);
    }

    const [existing] = await connection.query(
      `SELECT id FROM heritage_records
       WHERE district_id = ? AND category_id = ? AND title = ?
       LIMIT 1`,
      [districtId, categoryId, item.title]
    );

    let recordId;
    if (existing.length > 0) {
      recordId = existing[0].id;
      skippedRecords += 1;
    } else {
      const [result] = await connection.query(
        `INSERT INTO heritage_records
         (district_id, category_id, title, summary, details, specialty_tag, attributes_json, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          districtId,
          categoryId,
          item.title,
          item.summary,
          item.details,
          item.specialty_tag,
          JSON.stringify(item.attributes_json),
          item.status,
          createdBy
        ]
      );
      recordId = result.insertId;
      insertedRecords += 1;
    }

    if (item.image) {
      const [existingImg] = await connection.query(
        `SELECT id FROM heritage_images
         WHERE heritage_record_id = ? AND image_url = ?
         LIMIT 1`,
        [recordId, item.image.image_url]
      );

      if (existingImg.length === 0) {
        await connection.query(
          `INSERT INTO heritage_images
           (heritage_record_id, image_url, caption, is_primary, uploaded_at)
           VALUES (?, ?, ?, ?, NOW())`,
          [recordId, item.image.image_url, item.image.caption, item.image.is_primary]
        );
        insertedImages += 1;
      }
    }
  }

  return { insertedRecords, skippedRecords, insertedImages, createdBy };
}

async function main() {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const summary = await seedDemoHeritage(connection);
    await connection.commit();
    console.log(
      `Demo heritage seed complete: inserted=${summary.insertedRecords}, skipped=${summary.skippedRecords}, images_inserted=${summary.insertedImages}, created_by=${summary.createdBy}`
    );
  } catch (error) {
    await connection.rollback();
    console.error('Demo heritage seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  main();
}

module.exports = { seedDemoHeritage, DEMO_HERITAGE_RECORDS };
