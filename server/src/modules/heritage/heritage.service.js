// src/modules/heritage/heritage.service.js
// Service layer for Heritage module – uses the verified schema.
const pool = require('../../config/db');

// Whitelisted columns for heritage_records (excluding PK and auto columns)
// Verified columns: id, district_id, category_id, title, summary, details,
// specialty_tag, attributes_json, status, created_by, created_at, updated_at
const RECORD_COLUMNS = [
  'district_id',
  'category_id',
  'title',
  'summary',
  'details',
  'specialty_tag',
  'attributes_json',
  'status'
];

// Helper to build SET clause safely
function buildSetClause(data) {
  const fields = [];
  const values = [];
  for (const col of RECORD_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(data, col) && data[col] !== undefined) {
      fields.push(`${col} = ?`);
      if (col === 'attributes_json' && data[col] !== null && typeof data[col] === 'object') {
        values.push(JSON.stringify(data[col]));
      } else {
        values.push(data[col]);
      }
    }
  }
  return { fields, values };
}

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function isPositiveIntegerValue(value) {
  if (typeof value === 'boolean' || value === null || value === undefined || value === '') {
    return false;
  }
  if (typeof value !== 'number' && typeof value !== 'string') {
    return false;
  }
  const num = Number(value);
  return Number.isFinite(num) && Number.isSafeInteger(num) && num > 0;
}

async function verifyCategoryId(categoryId, connectionOrPool = pool) {
  const [rows] = await connectionOrPool.query(
    'SELECT id FROM heritage_categories WHERE id = ?',
    [categoryId]
  );
  return rows.length > 0;
}
async function verifyDistrictId(districtId, connectionOrPool = pool) {
  const [rows] = await connectionOrPool.query('SELECT id FROM districts WHERE id = ?', [
    districtId,
  ]);
  return rows.length > 0;
}

const VALID_ADMIN_STATUSES = ['Draft', 'Published', 'Archived'];

function normalizeHeritageStatus(status) {
  if (typeof status !== 'string') return null;
  const match = VALID_ADMIN_STATUSES.find(
    (s) => s.toLowerCase() === status.trim().toLowerCase()
  );
  return match || null;
}

function validateRecordFields(data) {
  if (data.district_id !== undefined && !isPositiveIntegerValue(data.district_id)) {
    throw createHttpError('Invalid district_id', 400);
  }
  if (data.category_id !== undefined && !isPositiveIntegerValue(data.category_id)) {
    throw createHttpError('Invalid category_id', 400);
  }
  if (data.title !== undefined) {
    if (typeof data.title !== 'string' || !data.title.trim() || data.title.trim().length > 180) {
      throw createHttpError('Invalid title; must be a non-empty string up to 180 characters', 400);
    }
    data.title = data.title.trim();
  }
  if (data.details !== undefined) {
    if (typeof data.details !== 'string' || !data.details.trim()) {
      throw createHttpError('Invalid details; must be a non-empty string', 400);
    }
    data.details = data.details.trim();
  }
  if (data.summary !== undefined && data.summary !== null) {
    if (typeof data.summary !== 'string' || data.summary.length > 500) {
      throw createHttpError('Invalid summary; must be a string up to 500 characters', 400);
    }
  }
  if (data.specialty_tag !== undefined && data.specialty_tag !== null) {
    if (typeof data.specialty_tag !== 'string' || data.specialty_tag.length > 120) {
      throw createHttpError('Invalid specialty_tag; must be a string up to 120 characters', 400);
    }
  }
  if (data.attributes_json !== undefined && data.attributes_json !== null) {
    if (typeof data.attributes_json === 'string') {
      try {
        JSON.parse(data.attributes_json);
      } catch {
        throw createHttpError('Invalid attributes_json; must be valid JSON', 400);
      }
    } else if (typeof data.attributes_json !== 'object') {
      throw createHttpError('Invalid attributes_json; must be a JSON object, array, or valid JSON string', 400);
    }
  }
}

// CREATE – ADMIN only
async function createRecord(data, images = []) {
  // Required fields enforcement
  const required = ['district_id', 'category_id', 'title', 'details', 'status'];
  const missing = required.filter(
    (f) => !(f in data) || data[f] === undefined || data[f] === null
  );
  if (missing.length) {
    throw createHttpError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const normalizedStatus = normalizeHeritageStatus(data.status);
  if (!normalizedStatus) {
    throw createHttpError(`Invalid status; allowed: ${VALID_ADMIN_STATUSES.join(', ')}`, 400);
  }
  const cleanData = { ...data, status: normalizedStatus };
  validateRecordFields(cleanData);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (cleanData.category_id && !(await verifyCategoryId(cleanData.category_id, connection))) {
      throw createHttpError('Invalid category_id', 400);
    }
    if (cleanData.district_id && !(await verifyDistrictId(cleanData.district_id, connection))) {
      throw createHttpError('Invalid district_id', 400);
    }
    const { fields, values } = buildSetClause(cleanData);
    // Append created_by explicitly (trusted value supplied by controller)
    if (Object.prototype.hasOwnProperty.call(cleanData, 'created_by')) {
      fields.push('created_by');
      values.push(cleanData.created_by);
    }
    if (fields.length === 0) {
      throw createHttpError('No valid fields to insert', 400);
    }
    const sql = `INSERT INTO heritage_records (${fields
      .map((f) => f.includes('=') ? f.split(' = ')[0] : f)
      .join(', ')}) VALUES (${values.map(() => '?').join(', ')})`;
    const [result] = await connection.query(sql, values);
    const recordId = result.insertId;

    // Insert images (if any) – append only, never delete existing rows
    for (const img of images) {
      await connection.query(
        'INSERT INTO heritage_images (heritage_record_id, image_url, caption, is_primary, uploaded_at) VALUES (?, ?, ?, ?, NOW())',
        [recordId, img.image_url, img.caption || null, img.is_primary ? 1 : 0]
      );
    }
    await connection.commit();
    return await getAnyById(recordId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

const SORT_OPTIONS = {
  newest: 'hr.created_at DESC, hr.id DESC',
  oldest: 'hr.created_at ASC, hr.id ASC',
  title_asc: 'hr.title ASC, hr.id ASC',
  title_desc: 'hr.title DESC, hr.id DESC',
};

// Build shared WHERE clause for heritage list queries
function buildListFilters({ district_id, category_id, category, division_id, q, status }, includeStatusFilter = true) {
  const where = [];
  const params = [];

  if (includeStatusFilter) {
    where.push('hr.status = ?');
    params.push(status || 'Published');
  } else if (status) {
    where.push('hr.status = ?');
    params.push(status);
  }

  if (district_id) {
    where.push('hr.district_id = ?');
    params.push(district_id);
  }
  if (category_id) {
    where.push('hr.category_id = ?');
    params.push(category_id);
  }
  if (category) {
    where.push('hc.slug = ?');
    params.push(category);
  }
  if (division_id) {
    where.push('d.division_id = ?');
    params.push(division_id);
  }
  if (q) {
    const pattern = `%${q}%`;
    where.push('(hr.title LIKE ? OR hr.summary LIKE ? OR hr.details LIKE ? OR hr.specialty_tag LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }

  return {
    whereClause: where.length ? `WHERE ${where.join(' AND ')}` : '',
    params,
  };
}

async function attachHeritageImages(record, id) {
  const [imgRows] = await pool.query(
    `SELECT hi.id, hi.image_url, hi.caption, hi.is_primary, hi.uploaded_at,
            hia.original_source_url, hia.source_name, hia.author,
            hia.license_name, hia.license_url, hia.attribution_text, hia.alt_text
     FROM heritage_images hi
     LEFT JOIN heritage_image_attributions hia ON hia.heritage_image_id = hi.id
     WHERE hi.heritage_record_id = ?
     ORDER BY hi.is_primary DESC, hi.id ASC`,
    [id]
  );
  record.primary_image_url = imgRows.length ? imgRows[0].image_url : null;
  record.images = imgRows;
  return record;
}

// READ single – public, only Published (no internal created_by/timestamps)
async function getPublishedById(id) {
  const [rows] = await pool.query(
    `SELECT hr.id, hr.district_id, hr.category_id, hr.title, hr.summary, hr.details,
            hr.specialty_tag, hr.attributes_json, hr.status,
            d.name AS district_name, d.slug AS district_slug,
            dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug,
            hc.name AS category_name, hc.slug AS category_slug
     FROM heritage_records hr
     INNER JOIN districts d ON d.id = hr.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     INNER JOIN heritage_categories hc ON hc.id = hr.category_id
     WHERE hr.id = ? AND hr.status = "Published"`,
    [id]
  );
  if (!rows.length) return null;
  const record = await attachHeritageImages(rows[0], id);

  const [linkedDestinations] = await pool.query(
    `SELECT td.id, td.name, td.slug,
            d.name AS district_name,
            dc.name AS category_name,
            (SELECT di.image_url
             FROM destination_images di
             WHERE di.destination_id = td.id
             ORDER BY di.is_primary DESC, di.id ASC
             LIMIT 1) AS primary_image_url
     FROM destination_heritage_links dhl
     INNER JOIN tourist_destinations td ON td.id = dhl.destination_id
     INNER JOIN districts d ON d.id = td.district_id
     INNER JOIN destination_categories dc ON dc.id = td.category_id
     WHERE dhl.heritage_record_id = ? AND td.status = "PUBLISHED"
     ORDER BY td.name ASC, td.id ASC`,
    [id]
  );
  record.linked_destinations = linkedDestinations;

  return record;
}

// Helper to fetch a record regardless of its status (used by updateRecord and admin read)
async function getAnyById(id) {
  const [rows] = await pool.query(
    `SELECT hr.*,
            d.name AS district_name, d.slug AS district_slug,
            dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug,
            hc.name AS category_name, hc.slug AS category_slug
     FROM heritage_records hr
     INNER JOIN districts d ON d.id = hr.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     INNER JOIN heritage_categories hc ON hc.id = hr.category_id
     WHERE hr.id = ?`,
    [id]
  );
  if (!rows.length) return null;
  return attachHeritageImages(rows[0], id);
}

// LIST – public, only Published, pagination, sorting, search & filters
async function listPublished({ district_id, category_id, category, division_id, q, sort = 'newest', limit = 20, offset = 0 }) {
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;
  const { whereClause, params } = buildListFilters(
    { district_id, category_id, category, division_id, q, status: 'Published' },
    true
  );

  const countSql = `
    SELECT COUNT(*) AS total
    FROM heritage_records hr
    INNER JOIN districts d ON d.id = hr.district_id
    INNER JOIN heritage_categories hc ON hc.id = hr.category_id
    ${whereClause}
  `;
  const [countRows] = await pool.query(countSql, params);
  const total = countRows[0].total;

  const dataSql = `
    SELECT hr.id, hr.district_id, hr.category_id, hr.title, hr.summary, hr.details,
           hr.specialty_tag, hr.attributes_json, hr.status,
           d.name AS district_name, d.slug AS district_slug,
           dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug,
           hc.name AS category_name, hc.slug AS category_slug,
           (SELECT hi.image_url
            FROM heritage_images hi
            WHERE hi.heritage_record_id = hr.id
            ORDER BY hi.is_primary DESC, hi.id ASC
            LIMIT 1) AS primary_image_url
    FROM heritage_records hr
    INNER JOIN districts d ON d.id = hr.district_id
    INNER JOIN divisions dv ON dv.id = d.division_id
    INNER JOIN heritage_categories hc ON hc.id = hr.category_id
    ${whereClause}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `;
  const [rows] = await pool.query(dataSql, [...params, Number(limit), Number(offset)]);
  return { records: rows, total };
}

// LIST – ADMIN only, includes Draft/Published/Archived
async function listAdminRecords({ status, district_id, category_id, category, division_id, q, sort = 'newest', limit = 20, offset = 0 }) {
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;
  const { whereClause, params } = buildListFilters(
    { status, district_id, category_id, category, division_id, q },
    false
  );

  const countSql = `
    SELECT COUNT(*) AS total
    FROM heritage_records hr
    INNER JOIN districts d ON d.id = hr.district_id
    INNER JOIN heritage_categories hc ON hc.id = hr.category_id
    ${whereClause}
  `;
  const [countRows] = await pool.query(countSql, params);
  const total = countRows[0].total;

  const dataSql = `
    SELECT hr.id, hr.district_id, hr.category_id, hr.title, hr.summary, hr.details,
           hr.specialty_tag, hr.attributes_json, hr.status, hr.created_by, hr.created_at, hr.updated_at,
           d.name AS district_name, d.slug AS district_slug,
           dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug,
           hc.name AS category_name, hc.slug AS category_slug,
           (SELECT hi.image_url
            FROM heritage_images hi
            WHERE hi.heritage_record_id = hr.id
            ORDER BY hi.is_primary DESC, hi.id ASC
            LIMIT 1) AS primary_image_url
    FROM heritage_records hr
    INNER JOIN districts d ON d.id = hr.district_id
    INNER JOIN divisions dv ON dv.id = d.division_id
    INNER JOIN heritage_categories hc ON hc.id = hr.category_id
    ${whereClause}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `;
  const [rows] = await pool.query(dataSql, [...params, Number(limit), Number(offset)]);
  return { records: rows, total };
}

// LIST CATEGORIES – public read-only
async function listCategories() {
  const [rows] = await pool.query(
    `SELECT hc.id, hc.name, hc.slug, hc.description, hc.sort_order,
            COUNT(hr.id) AS published_count
     FROM heritage_categories hc
     LEFT JOIN heritage_records hr ON hr.category_id = hc.id AND hr.status = "Published"
     GROUP BY hc.id, hc.name, hc.slug, hc.description, hc.sort_order
     ORDER BY hc.sort_order ASC, hc.id ASC`
  );
  return rows;
}

// UPDATE – ADMIN only
async function updateRecord(id, data, images) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Verify record exists
    const [exist] = await connection.query(
      'SELECT id FROM heritage_records WHERE id = ?',
      [id]
    );
    if (!exist.length) {
      throw createHttpError('Record not found', 404);
    }

    // Prevent changing created_by via updates
    const cleanData = { ...data };
    if (Object.prototype.hasOwnProperty.call(cleanData, 'created_by')) {
      delete cleanData.created_by;
    }

    if (Object.prototype.hasOwnProperty.call(cleanData, 'status') && cleanData.status !== undefined) {
      const normalizedStatus = normalizeHeritageStatus(cleanData.status);
      if (!normalizedStatus) {
        throw createHttpError(`Invalid status; allowed: ${VALID_ADMIN_STATUSES.join(', ')}`, 400);
      }
      cleanData.status = normalizedStatus;
    }

    validateRecordFields(cleanData);

    // Foreign key validation (if fields provided)
    if (cleanData.category_id && !(await verifyCategoryId(cleanData.category_id, connection))) {
      throw createHttpError('Invalid category_id', 400);
    }
    if (cleanData.district_id && !(await verifyDistrictId(cleanData.district_id, connection))) {
      throw createHttpError('Invalid district_id', 400);
    }

    // Build UPDATE clause
    const { fields, values } = buildSetClause(cleanData);
    if (fields.length) {
      const sql = `UPDATE heritage_records SET ${fields.join(', ')} WHERE id = ?`;
      await connection.query(sql, [...values, id]);
    }

    // Image handling – append new images if array supplied (do not delete existing)
    if (Array.isArray(images)) {
      for (const img of images) {
        await connection.query(
          'INSERT INTO heritage_images (heritage_record_id, image_url, caption, is_primary, uploaded_at) VALUES (?, ?, ?, ?, NOW())',
          [id, img.image_url, img.caption || null, img.is_primary ? 1 : 0]
        );
      }
    }

    await connection.commit();
    // Return updated record (including images) regardless of status
    return await getAnyById(id);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

// UPDATE STATUS – ADMIN only (Draft, Published, Archived)
async function updateRecordStatus(id, status) {
  const normalizedStatus = normalizeHeritageStatus(status);
  if (!normalizedStatus) {
    throw createHttpError(`Invalid status; allowed: ${VALID_ADMIN_STATUSES.join(', ')}`, 400);
  }

  const [exist] = await pool.query(
    'SELECT id FROM heritage_records WHERE id = ? LIMIT 1',
    [id]
  );
  if (!exist.length) {
    throw createHttpError('Record not found', 404);
  }

  await pool.query(
    'UPDATE heritage_records SET status = ?, updated_at = NOW() WHERE id = ?',
    [normalizedStatus, id]
  );

  return getAnyById(id);
}

// DELETE – not permitted (per requirement)
async function deleteRecord() {
  throw createHttpError('Deletion of heritage records is not permitted', 403);
}

module.exports = {
  createRecord,
  getPublishedById,
  getAnyById,
  listPublished,
  listAdminRecords,
  listCategories,
  updateRecord,
  updateRecordStatus,
  deleteRecord,
  // helpers for controller validation
  verifyCategoryId,
  verifyDistrictId,
  normalizeHeritageStatus,
  RECORD_COLUMNS,
  SORT_OPTIONS,
  VALID_ADMIN_STATUSES,
};
