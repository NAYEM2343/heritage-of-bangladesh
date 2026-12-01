const pool = require('../../config/db');

/**
 * List all administrative divisions with district counts.
 */
async function listDivisions() {
  const [rows] = await pool.query(
    `SELECT dv.id, dv.name, dv.slug, dv.description, dv.latitude, dv.longitude,
            COUNT(d.id) AS district_count
     FROM divisions dv
     LEFT JOIN districts d ON d.division_id = dv.id
     GROUP BY dv.id, dv.name, dv.slug, dv.description, dv.latitude, dv.longitude
     ORDER BY dv.id ASC`
  );
  return rows;
}

/**
 * Get a single division by ID along with its districts.
 */
async function getDivisionById(id) {
  const [rows] = await pool.query(
    'SELECT id, name, slug, description, latitude, longitude FROM divisions WHERE id = ? LIMIT 1',
    [id]
  );
  if (!rows.length) return null;

  const division = rows[0];
  const [districts] = await pool.query(
    `SELECT id, division_id, name, slug, overview, latitude, longitude
     FROM districts
     WHERE division_id = ?
     ORDER BY name ASC, id ASC`,
    [id]
  );
  division.districts = districts;
  division.district_count = districts.length;
  return division;
}

/**
 * List districts with optional division_id filter, keyword search, and optional pagination.
 */
async function listDistricts({ division_id, q, limit, offset = 0 } = {}) {
  const where = [];
  const params = [];

  if (division_id) {
    where.push('d.division_id = ?');
    params.push(division_id);
  }

  if (q) {
    const pattern = `%${q}%`;
    where.push('(d.name LIKE ? OR d.slug LIKE ? OR d.overview LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM districts d ${whereClause}`,
    params
  );
  const total = countRows[0].total;

  let sql = `
    SELECT d.id, d.division_id, d.name, d.slug, d.overview, d.latitude, d.longitude,
           dv.name AS division_name, dv.slug AS division_slug,
           (SELECT COUNT(*)
            FROM heritage_records hr
            WHERE hr.district_id = d.id AND hr.status = "Published") AS heritage_count
    FROM districts d
    INNER JOIN divisions dv ON dv.id = d.division_id
    ${whereClause}
    ORDER BY d.name ASC, d.id ASC
  `;

  const queryParams = [...params];
  if (limit !== undefined) {
    sql += ' LIMIT ? OFFSET ?';
    queryParams.push(Number(limit), Number(offset));
  }

  const [rows] = await pool.query(sql, queryParams);
  return { districts: rows, total };
}

/**
 * Get a single district by ID, including division details and published heritage records.
 */
async function getDistrictById(id) {
  const [rows] = await pool.query(
    `SELECT d.id, d.division_id, d.name, d.slug, d.overview, d.latitude, d.longitude,
            dv.name AS division_name, dv.slug AS division_slug
     FROM districts d
     INNER JOIN divisions dv ON dv.id = d.division_id
     WHERE d.id = ?
     LIMIT 1`,
    [id]
  );
  if (!rows.length) return null;

  const district = rows[0];
  const [heritageRows] = await pool.query(
    `SELECT hr.id, hr.category_id, hr.title, hr.summary, hr.specialty_tag,
            hc.name AS category_name, hc.slug AS category_slug,
            (SELECT hi.image_url
             FROM heritage_images hi
             WHERE hi.heritage_record_id = hr.id
             ORDER BY hi.is_primary DESC, hi.id ASC
             LIMIT 1) AS primary_image_url
     FROM heritage_records hr
     INNER JOIN heritage_categories hc ON hc.id = hr.category_id
     WHERE hr.district_id = ? AND hr.status = "Published"
     ORDER BY hr.created_at DESC, hr.id DESC`,
    [id]
  );

  district.heritage_count = heritageRows.length;
  district.heritage_records = heritageRows;
  return district;
}

module.exports = {
  listDivisions,
  getDivisionById,
  listDistricts,
  getDistrictById,
};
