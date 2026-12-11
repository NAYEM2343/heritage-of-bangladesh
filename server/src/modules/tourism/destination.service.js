const pool = require('../../config/db');

const SORT_OPTIONS = {
  newest: 'td.created_at DESC, td.id DESC',
  name_asc: 'td.name ASC, td.id ASC',
  name_desc: 'td.name DESC, td.id DESC',
};

function toCoordinateNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Batch-load geographical_locations for a list of destinations without
 * multiplying rows or distorting pagination counts.
 *
 * @param {Array<object>} destinations
 * @returns {Promise<Array<object>>}
 */
async function attachLocations(destinations) {
  if (!Array.isArray(destinations) || destinations.length === 0) {
    return destinations;
  }

  const destinationIds = destinations.map((d) => d.id);
  const [locationRows] = await pool.query(
    `SELECT id, district_id, destination_id, title, location_type, description, latitude, longitude
     FROM geographical_locations
     WHERE destination_id IN (?)
     ORDER BY id ASC`,
    [destinationIds]
  );

  const locationsByDest = new Map();
  for (const row of locationRows) {
    const latitude = toCoordinateNumber(row.latitude);
    const longitude = toCoordinateNumber(row.longitude);
    const normalized = {
      id: row.id,
      district_id: row.district_id,
      title: row.title,
      location_type: row.location_type,
      description: row.description ?? null,
      latitude,
      longitude,
    };
    if (!locationsByDest.has(row.destination_id)) {
      locationsByDest.set(row.destination_id, []);
    }
    locationsByDest.get(row.destination_id).push(normalized);
  }

  for (const dest of destinations) {
    const locations = locationsByDest.get(dest.id) || [];
    const primary = locations.find(
      (loc) => loc.latitude !== null && loc.longitude !== null
    );
    dest.locations = locations;
    dest.latitude = primary ? primary.latitude : null;
    dest.longitude = primary ? primary.longitude : null;
  }

  return destinations;
}

/**
 * List destination categories along with published destination counts.
 */
async function listCategories() {
  const [rows] = await pool.query(
    `SELECT dc.id, dc.name, dc.slug,
            COUNT(td.id) AS published_count
     FROM destination_categories dc
     LEFT JOIN tourist_destinations td
       ON td.category_id = dc.id AND td.status = "PUBLISHED"
     GROUP BY dc.id, dc.name, dc.slug
     ORDER BY dc.name ASC, dc.id ASC`
  );
  return rows;
}

/**
 * List published tourist destinations with filtering, search, sorting, and pagination.
 */
async function listPublishedDestinations({
  district_id,
  category_id,
  division_id,
  q,
  sort = 'newest',
  limit = 20,
  offset = 0,
}) {
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;
  const where = ['td.status = "PUBLISHED"'];
  const params = [];

  if (district_id) {
    where.push('td.district_id = ?');
    params.push(district_id);
  }
  if (category_id) {
    where.push('td.category_id = ?');
    params.push(category_id);
  }
  if (division_id) {
    where.push('d.division_id = ?');
    params.push(division_id);
  }
  if (q) {
    const pattern = `%${q}%`;
    where.push('(td.name LIKE ? OR td.description LIKE ? OR td.best_season LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const whereClause = `WHERE ${where.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM tourist_destinations td
     INNER JOIN districts d ON d.id = td.district_id
     ${whereClause}`,
    params
  );
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `SELECT td.id, td.district_id, td.category_id, td.name, td.slug, td.description,
            td.best_season, td.entry_info, td.status,
            d.name AS district_name, d.slug AS district_slug,
            dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug,
            dc.name AS category_name, dc.slug AS category_slug,
            (SELECT di.image_url
             FROM destination_images di
             WHERE di.destination_id = td.id
             ORDER BY di.is_primary DESC, di.id ASC
             LIMIT 1) AS primary_image_url
     FROM tourist_destinations td
     INNER JOIN districts d ON d.id = td.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     INNER JOIN destination_categories dc ON dc.id = td.category_id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  await attachLocations(rows);
  return { destinations: rows, total };
}

/**
 * Shared loader for a single published destination matched by ID or slug,
 * including images, locations, and explicitly linked published heritage records.
 */
async function getPublishedDestination(lookupField, value) {
  const column = lookupField === 'slug' ? 'td.slug' : 'td.id';

  const [rows] = await pool.query(
    `SELECT td.id, td.district_id, td.category_id, td.name, td.slug, td.description,
            td.best_season, td.entry_info, td.status,
            d.name AS district_name, d.slug AS district_slug,
            dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug,
            dc.name AS category_name, dc.slug AS category_slug
     FROM tourist_destinations td
     INNER JOIN districts d ON d.id = td.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     INNER JOIN destination_categories dc ON dc.id = td.category_id
     WHERE ${column} = ? AND td.status = "PUBLISHED"
     LIMIT 1`,
    [value]
  );

  if (!rows.length) return null;

  const destination = rows[0];
  const [images] = await pool.query(
    `SELECT di.id, di.image_url, di.caption, di.is_primary,
            dia.original_source_url, dia.author, dia.license_name,
            dia.license_url, dia.attribution_text
     FROM destination_images di
     LEFT JOIN destination_image_attributions dia ON dia.destination_image_id = di.id
     WHERE di.destination_id = ?
     ORDER BY di.is_primary DESC, di.id ASC`,
    [destination.id]
  );
  destination.primary_image_url = images.length ? images[0].image_url : null;
  destination.images = images;
  await attachLocations([destination]);

  const [linkedHeritage] = await pool.query(
    `SELECT hr.id, hr.title, hr.summary,
            d.name AS district_name,
            hc.name AS category_name,
            hr.specialty_tag
     FROM destination_heritage_links dhl
     INNER JOIN heritage_records hr ON hr.id = dhl.heritage_record_id
     INNER JOIN districts d ON d.id = hr.district_id
     INNER JOIN heritage_categories hc ON hc.id = hr.category_id
     WHERE dhl.destination_id = ? AND hr.status = "Published"
     ORDER BY hr.id ASC`,
    [destination.id]
  );
  destination.linked_heritage_records = linkedHeritage;

  return destination;
}

/**
 * Get a single published tourist destination by ID with images, locations,
 * and explicitly linked heritage records.
 */
async function getPublishedDestinationById(id) {
  return getPublishedDestination('id', id);
}

/**
 * Get a single published tourist destination by slug with images, locations,
 * and explicitly linked heritage records.
 */
async function getPublishedDestinationBySlug(slug) {
  return getPublishedDestination('slug', slug);
}

module.exports = {
  listCategories,
  listPublishedDestinations,
  getPublishedDestinationById,
  getPublishedDestinationBySlug,
  SORT_OPTIONS,
};
