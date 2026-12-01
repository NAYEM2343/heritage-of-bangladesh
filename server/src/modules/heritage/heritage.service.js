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
    if (Object.prototype.hasOwnProperty.call(data, col)) {
      fields.push(`${col} = ?`);
      values.push(data[col]);
    }
  }
  return { fields, values };
}

// Verify foreign key existence (category & district)
async function verifyCategoryId(categoryId) {
  const [rows] = await pool.query(
    'SELECT id FROM heritage_categories WHERE id = ?',
    [categoryId]
  );
  return rows.length > 0;
}
async function verifyDistrictId(districtId) {
  const [rows] = await pool.query('SELECT id FROM districts WHERE id = ?', [
    districtId,
  ]);
  return rows.length > 0;
}

// CREATE – ADMIN only
async function createRecord(data, images = []) {
  // Required fields enforcement
  const required = ['district_id', 'category_id', 'title', 'details', 'status'];
  const missing = required.filter(
    (f) => !(f in data) || data[f] === undefined || data[f] === null
  );
  if (missing.length) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }

  // Foreign key validation
  if (data.category_id && !(await verifyCategoryId(data.category_id))) {
    throw new Error('Invalid category_id');
  }
  if (data.district_id && !(await verifyDistrictId(data.district_id))) {
    throw new Error('Invalid district_id');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const { fields, values } = buildSetClause(data);
    // Append created_by explicitly (trusted value supplied by controller)
    if (Object.prototype.hasOwnProperty.call(data, 'created_by')) {
      fields.push('created_by');
      values.push(data.created_by);
    }
    if (fields.length === 0) {
      throw new Error('No valid fields to insert');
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
    return { id: recordId, ...data, images };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

// READ single – public, only Published
async function getPublishedById(id) {
  const [rows] = await pool.query(
    'SELECT id, district_id, category_id, title, summary, details, specialty_tag, attributes_json, status FROM heritage_records WHERE id = ? AND status = "Published"',
    [id]
  );
  if (!rows.length) return null;
  const record = rows[0];
  const [imgRows] = await pool.query(
    'SELECT id, image_url, caption, is_primary, uploaded_at FROM heritage_images WHERE heritage_record_id = ?',
    [id]
  );
  record.images = imgRows;
  return record;
}

// Helper to fetch a record regardless of its status (used by updateRecord)
async function getAnyById(id) {
  const [rows] = await pool.query('SELECT * FROM heritage_records WHERE id = ?', [
    id,
  ]);
  if (!rows.length) return null;
  const record = rows[0];
  const [imgRows] = await pool.query(
    'SELECT id, image_url, caption, is_primary, uploaded_at FROM heritage_images WHERE heritage_record_id = ?',
    [id]
  );
  record.images = imgRows;
  return record;
}

// LIST – public, only Published, pagination & optional filters
async function listPublished({ district_id, category_id, limit = 20, offset = 0 }) {
  const where = ['status = "Published"'];
  const params = [];
  if (district_id) {
    where.push('district_id = ?');
    params.push(district_id);
  }
  if (category_id) {
    where.push('category_id = ?');
    params.push(category_id);
  }
  const sql = `SELECT id, district_id, category_id, title, summary, details, specialty_tag, attributes_json, status FROM heritage_records WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  params.push(Number(limit), Number(offset));
  const [rows] = await pool.query(sql, params);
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
      throw new Error('Record not found');
    }

    // Prevent changing created_by via updates
    if (Object.prototype.hasOwnProperty.call(data, 'created_by')) {
      delete data.created_by;
    }

    // Foreign key validation (if fields provided)
    if (data.category_id && !(await verifyCategoryId(data.category_id))) {
      throw new Error('Invalid category_id');
    }
    if (data.district_id && !(await verifyDistrictId(data.district_id))) {
      throw new Error('Invalid district_id');
    }

    // Build UPDATE clause
    const { fields, values } = buildSetClause(data);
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

// DELETE – not permitted (per requirement)
async function deleteRecord() {
  throw new Error('Deletion of heritage records is not permitted');
}

module.exports = {
  createRecord,
  getPublishedById,
  listPublished,
  updateRecord,
  deleteRecord,
  // helpers for controller validation
  verifyCategoryId,
  verifyDistrictId,
  RECORD_COLUMNS,
};
