const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const pool = require('../config/db');

const DATASET_PATH = path.resolve(__dirname, '../../../database/seed/destinations_dataset.json');
const CLIENT_PUBLIC_DIR = path.resolve(__dirname, '../../../client/public');

const LOCATION_TYPE_BY_CATEGORY = {
  'historical-archaeological': 'HERITAGE_SITE',
  'forts-palaces': 'LANDMARK',
  'religious-spiritual': 'RELIGIOUS_SITE',
  'natural-attractions': 'NATURAL_ATTRACTION',
  'forests-wetlands': 'PROTECTED_AREA',
  'museums-cultural': 'CULTURAL_SITE',
};

function shortLocationDescription(text) {
  if (!text) return null;
  const firstSentence = text.match(/[^.!?]+[.!?]+/)?.[0] || text;
  const trimmed = firstSentence.trim();
  return trimmed.length > 280 ? `${trimmed.slice(0, 277)}...` : trimmed;
}

/**
 * Repeatable transactional importer for researched Bangladesh tourism destinations.
 *
 * @param {import('mysql2/promise').PoolConnection} connection
 * @param {{ datasetPath?: string }} [options]
 */
async function importDestinations(connection, { datasetPath = DATASET_PATH } = {}) {
  const { categories, destinations } = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));

  const summary = {
    categoriesInserted: 0,
    destinationsInserted: 0,
    destinationsSkipped: 0,
    locationsInserted: 0,
    sourcesInserted: 0,
    imagesInserted: 0,
    attributionsInserted: 0,
    heritageLinksInserted: 0,
  };

  for (const cat of categories) {
    const [existing] = await connection.query(
      'SELECT id FROM destination_categories WHERE slug = ? LIMIT 1',
      [cat.slug]
    );
    if (existing.length === 0) {
      await connection.query(
        'INSERT INTO destination_categories (name, slug) VALUES (?, ?)',
        [cat.name, cat.slug]
      );
      summary.categoriesInserted += 1;
    }
  }

  const [catRows] = await connection.query('SELECT id, slug FROM destination_categories');
  const categoryIdBySlug = new Map(catRows.map((c) => [c.slug, c.id]));

  const [distRows] = await connection.query('SELECT id FROM districts');
  const validDistrictIds = new Set(distRows.map((d) => d.id));

  const [heritageRows] = await connection.query('SELECT id FROM heritage_records');
  const validHeritageIds = new Set(heritageRows.map((h) => h.id));

  for (const item of destinations) {
    if (!validDistrictIds.has(item.district_id)) {
      throw new Error(`Invalid district_id ${item.district_id} for ${item.name}`);
    }
    const categoryId = categoryIdBySlug.get(item.category_slug);
    if (!categoryId) {
      throw new Error(`Invalid category_slug ${item.category_slug} for ${item.name}`);
    }

    const [existingDest] = await connection.query(
      `SELECT id FROM tourist_destinations
       WHERE slug = ? OR (district_id = ? AND name = ?)
       LIMIT 1`,
      [item.slug, item.district_id, item.name]
    );

    let destinationId;
    if (existingDest.length > 0) {
      destinationId = existingDest[0].id;
      summary.destinationsSkipped += 1;
    } else {
      const [res] = await connection.query(
        `INSERT INTO tourist_destinations
         (district_id, category_id, name, slug, description, best_season, entry_info, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.district_id,
          categoryId,
          item.name,
          item.slug,
          item.description,
          item.best_season ?? null,
          item.entry_info ?? null,
          item.status || 'PUBLISHED',
        ]
      );
      destinationId = res.insertId;
      summary.destinationsInserted += 1;
    }

    if (
      typeof item.latitude === 'number' &&
      Number.isFinite(item.latitude) &&
      typeof item.longitude === 'number' &&
      Number.isFinite(item.longitude)
    ) {
      const [existingLoc] = await connection.query(
        'SELECT id FROM geographical_locations WHERE destination_id = ? LIMIT 1',
        [destinationId]
      );
      if (existingLoc.length === 0) {
        await connection.query(
          `INSERT INTO geographical_locations
           (district_id, destination_id, title, location_type, description, latitude, longitude)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            item.district_id,
            destinationId,
            item.name.slice(0, 150),
            LOCATION_TYPE_BY_CATEGORY[item.category_slug] || 'LANDMARK',
            shortLocationDescription(item.description),
            item.latitude,
            item.longitude,
          ]
        );
        summary.locationsInserted += 1;
      }
    }

    if (item.source_url) {
      const [existingSrc] = await connection.query(
        'SELECT id FROM destination_sources WHERE destination_id = ? AND source_url = ? LIMIT 1',
        [destinationId, item.source_url]
      );
      if (existingSrc.length === 0) {
        const isWikidata = item.source_url.includes('wikidata.org');
        await connection.query(
          `INSERT INTO destination_sources
           (destination_id, source_url, source_title, source_type, notes)
           VALUES (?, ?, ?, ?, ?)`,
          [
            destinationId,
            item.source_url,
            `${item.name} — ${isWikidata ? 'Wikidata' : 'Wikipedia'}`.slice(0, 255),
            isWikidata ? 'structured-data' : 'encyclopedia',
            'Verified against Bangladesh district GeoJSON boundaries.',
          ]
        );
        summary.sourcesInserted += 1;
      }
    }

    if (item.image && item.image.image_url) {
      const localRel = item.image.image_url.replace(/^\/+/, '');
      const localFile = path.join(CLIENT_PUBLIC_DIR, localRel);
      if (!fs.existsSync(localFile)) {
        throw new Error(`Missing local destination image file: ${localFile}`);
      }

      const [existingImg] = await connection.query(
        'SELECT id FROM destination_images WHERE destination_id = ? AND image_url = ? LIMIT 1',
        [destinationId, item.image.image_url]
      );

      let destinationImageId;
      if (existingImg.length > 0) {
        destinationImageId = existingImg[0].id;
      } else {
        const [imgRes] = await connection.query(
          `INSERT INTO destination_images
           (destination_id, image_url, caption, is_primary)
           VALUES (?, ?, ?, 1)`,
          [destinationId, item.image.image_url, item.image.caption]
        );
        destinationImageId = imgRes.insertId;
        summary.imagesInserted += 1;
      }

      const [existingAttr] = await connection.query(
        'SELECT id FROM destination_image_attributions WHERE destination_image_id = ? LIMIT 1',
        [destinationImageId]
      );
      if (existingAttr.length === 0) {
        await connection.query(
          `INSERT INTO destination_image_attributions
           (destination_image_id, original_source_url, author, license_name, license_url, attribution_text)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            destinationImageId,
            item.image.original_source_url,
            item.image.author,
            item.image.license_name,
            item.image.license_url,
            item.image.attribution_text,
          ]
        );
        summary.attributionsInserted += 1;
      }
    }

    if (item.heritage_record_id) {
      if (!validHeritageIds.has(item.heritage_record_id)) {
        throw new Error(`Invalid heritage_record_id ${item.heritage_record_id} for ${item.name}`);
      }
      const [existingLink] = await connection.query(
        `SELECT id FROM destination_heritage_links
         WHERE destination_id = ? AND heritage_record_id = ?
         LIMIT 1`,
        [destinationId, item.heritage_record_id]
      );
      if (existingLink.length === 0) {
        await connection.query(
          `INSERT INTO destination_heritage_links (destination_id, heritage_record_id)
           VALUES (?, ?)`,
          [destinationId, item.heritage_record_id]
        );
        summary.heritageLinksInserted += 1;
      }
    }
  }

  return summary;
}

async function main() {
  let connection = null;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const summary = await importDestinations(connection);
    await connection.commit();
    console.log('Destination import complete:', JSON.stringify(summary));
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Destination import failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (connection) {
      connection.release();
    }
    await pool.end();
  }
}

if (require.main === module) {
  main();
}

module.exports = { importDestinations, DATASET_PATH };
