const pool = require('../../config/db');

const SORT_OPTIONS = {
  newest: 'td.created_at DESC, td.id DESC',
  name_asc: 'td.name ASC, td.id ASC',
  name_desc: 'td.name DESC, td.id DESC',
};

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

  return { destinations: rows, total };
}

/**
 * Get a single published tourist destination by ID with images and location/category details.
 */
async function getPublishedDestinationById(id) {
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
     WHERE td.id = ? AND td.status = "PUBLISHED"
     LIMIT 1`,
    [id]
  );

  if (!rows.length) return null;

  const destination = rows[0];
  const [images] = await pool.query(
    `SELECT id, image_url, caption, is_primary
     FROM destination_images
     WHERE destination_id = ?
     ORDER BY is_primary DESC, id ASC`,
    [id]
  );
  destination.primary_image_url = images.length ? images[0].image_url : null;
  destination.images = images;
  return destination;
}

module.exports = {
  listCategories,
  listPublishedDestinations,
  getPublishedDestinationById,
  SORT_OPTIONS,
};
