const pool = require('../../config/db');

const VALID_VERIFICATION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];
const REVIEW_DECISIONS = ['APPROVED', 'REJECTED'];

function normalizeVerificationStatus(status) {
  if (typeof status !== 'string') return null;
  const upper = status.trim().toUpperCase();
  return VALID_VERIFICATION_STATUSES.includes(upper) ? upper : null;
}

function formatApplicationRow(row, reviewerUserId = null) {
  if (!row) return null;
  const result = {
    id: row.verification_id ?? row.id,
    seller_id: row.seller_id,
    shop_name: row.shop_name,
    description: row.description ?? null,
    origin_district_id: row.origin_district_id,
    origin_district_name: row.origin_district_name ?? null,
    origin_division_name: row.origin_division_name ?? null,
    business_registration_ref: row.business_registration_ref,
    notes: row.notes ?? null,
    status: row.status,
    is_approved: Boolean(row.is_approved),
    is_active: Boolean(row.is_active),
    submitted_at: row.submitted_at,
    reviewed_at: row.reviewed_at ?? null,
    reviewed_by: row.reviewed_by ?? null,
    reviewer_name: row.reviewer_name ?? null,
  };

  if (row.applicant_name !== undefined) {
    result.applicant_name = row.applicant_name;
  }
  if (row.has_seller_role !== undefined) {
    result.has_seller_role = Boolean(row.has_seller_role);
  }
  if (reviewerUserId !== null && row.applicant_user_id !== undefined) {
    result.is_self_application = Number(row.applicant_user_id) === Number(reviewerUserId);
  }

  return result;
}

/**
 * Retrieve the authenticated user's seller record and latest verification status.
 */
async function getMySellerApplication(userId) {
  const [rows] = await pool.query(
    `SELECT s.id AS seller_id,
            s.shop_name,
            s.origin_district_id,
            s.description,
            s.is_approved,
            s.is_active,
            d.name AS origin_district_name,
            dv.name AS origin_division_name,
            sv.id AS verification_id,
            sv.business_registration_ref,
            sv.notes,
            sv.status,
            sv.submitted_at,
            sv.reviewed_at,
            sv.reviewed_by,
            rv.full_name AS reviewer_name,
            EXISTS (
              SELECT 1
              FROM user_roles ur
              INNER JOIN roles r ON r.id = ur.role_id
              WHERE ur.user_id = s.user_id AND r.role_code = 'SELLER'
            ) AS has_seller_role
     FROM sellers s
     INNER JOIN districts d ON d.id = s.origin_district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     LEFT JOIN seller_verification sv ON sv.id = (
       SELECT sv2.id
       FROM seller_verification sv2
       WHERE sv2.seller_id = s.id
       ORDER BY sv2.id DESC
       LIMIT 1
     )
     LEFT JOIN users rv ON rv.id = sv.reviewed_by
     WHERE s.user_id = ?
     LIMIT 1`,
    [userId]
  );

  if (!rows.length) return null;
  const row = rows[0];
  if (!row.status) {
    row.status = row.is_approved ? 'APPROVED' : 'PENDING';
  }
  return formatApplicationRow(row);
}

/**
 * Create a pending seller profile and verification application for an authenticated user.
 * Never grants SELLER role or approved status prior to admin verification.
 */
async function submitSellerApplication(
  userId,
  { shop_name, origin_district_id, description, business_registration_ref, notes }
) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [districtRows] = await connection.query(
      'SELECT id FROM districts WHERE id = ? LIMIT 1',
      [origin_district_id]
    );
    if (!districtRows.length) {
      const err = new Error('Selected origin district does not exist');
      err.statusCode = 400;
      throw err;
    }

    const [existingSellers] = await connection.query(
      `SELECT s.id, s.is_approved,
              (SELECT sv.status
               FROM seller_verification sv
               WHERE sv.seller_id = s.id
               ORDER BY sv.id DESC
               LIMIT 1) AS verification_status
       FROM sellers s
       WHERE s.user_id = ?
       FOR UPDATE`,
      [userId]
    );

    if (existingSellers.length > 0) {
      const existing = existingSellers[0];
      const currentStatus =
        existing.verification_status || (existing.is_approved ? 'APPROVED' : 'PENDING');
      const err = new Error(
        `A seller application already exists for your account (status: ${currentStatus})`
      );
      err.statusCode = 409;
      throw err;
    }

    const [shopRows] = await connection.query(
      'SELECT id FROM sellers WHERE LOWER(shop_name) = LOWER(?) LIMIT 1',
      [shop_name]
    );
    if (shopRows.length > 0) {
      const err = new Error('Shop name is already taken');
      err.statusCode = 409;
      throw err;
    }

    const [sellerResult] = await connection.query(
      `INSERT INTO sellers
       (user_id, shop_name, origin_district_id, description, is_approved, is_active)
       VALUES (?, ?, ?, ?, 0, 1)`,
      [userId, shop_name, origin_district_id, description || null]
    );

    await connection.query(
      `INSERT INTO seller_verification
       (seller_id, business_registration_ref, notes, status)
       VALUES (?, ?, ?, 'PENDING')`,
      [sellerResult.insertId, business_registration_ref, notes || null]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      const dupErr = new Error('Duplicate seller account or shop name');
      dupErr.statusCode = 409;
      throw dupErr;
    }
    throw error;
  } finally {
    connection.release();
  }

  return getMySellerApplication(userId);
}

/**
 * List seller verification applications for ADMIN review without exposing private user/payment data.
 */
async function listSellerApplicationsForAdmin({
  status,
  q,
  limit = 20,
  offset = 0,
  reviewerUserId,
}) {
  const where = [];
  const params = [];

  if (status) {
    where.push('sv.status = ?');
    params.push(status);
  }
  if (q) {
    const pattern = `%${q}%`;
    where.push('(s.shop_name LIKE ? OR sv.business_registration_ref LIKE ? OR u.full_name LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM seller_verification sv
     INNER JOIN sellers s ON s.id = sv.seller_id
     INNER JOIN users u ON u.id = s.user_id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT sv.id AS verification_id,
            sv.seller_id,
            sv.business_registration_ref,
            sv.notes,
            sv.status,
            sv.submitted_at,
            sv.reviewed_at,
            sv.reviewed_by,
            s.user_id AS applicant_user_id,
            s.shop_name,
            s.origin_district_id,
            s.description,
            s.is_approved,
            s.is_active,
            u.full_name AS applicant_name,
            d.name AS origin_district_name,
            dv.name AS origin_division_name,
            rv.full_name AS reviewer_name
     FROM seller_verification sv
     INNER JOIN sellers s ON s.id = sv.seller_id
     INNER JOIN users u ON u.id = s.user_id
     INNER JOIN districts d ON d.id = s.origin_district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     LEFT JOIN users rv ON rv.id = sv.reviewed_by
     ${whereClause}
     ORDER BY FIELD(sv.status, 'PENDING', 'REJECTED', 'APPROVED'), sv.submitted_at DESC, sv.id DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    applications: rows.map((row) => formatApplicationRow(row, reviewerUserId)),
    total: Number(countRows[0]?.total || 0),
  };
}

/**
 * Retrieve a single seller verification application by verification ID for ADMIN review.
 */
async function getSellerApplicationByIdForAdmin(verificationId, reviewerUserId) {
  const [rows] = await pool.query(
    `SELECT sv.id AS verification_id,
            sv.seller_id,
            sv.business_registration_ref,
            sv.notes,
            sv.status,
            sv.submitted_at,
            sv.reviewed_at,
            sv.reviewed_by,
            s.user_id AS applicant_user_id,
            s.shop_name,
            s.origin_district_id,
            s.description,
            s.is_approved,
            s.is_active,
            u.full_name AS applicant_name,
            d.name AS origin_district_name,
            dv.name AS origin_division_name,
            rv.full_name AS reviewer_name
     FROM seller_verification sv
     INNER JOIN sellers s ON s.id = sv.seller_id
     INNER JOIN users u ON u.id = s.user_id
     INNER JOIN districts d ON d.id = s.origin_district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     LEFT JOIN users rv ON rv.id = sv.reviewed_by
     WHERE sv.id = ?
     LIMIT 1`,
    [verificationId]
  );

  if (!rows.length) return null;
  return formatApplicationRow(rows[0], reviewerUserId);
}

/**
 * Approve or reject a pending seller verification application inside a database transaction.
 * Grants SELLER role only on approval; blocks self-review and repeated decisions.
 */
async function reviewSellerApplication(
  verificationId,
  reviewerUserId,
  { decision, notes }
) {
  const normalizedDecision =
    typeof decision === 'string' ? decision.trim().toUpperCase() : '';
  if (!REVIEW_DECISIONS.includes(normalizedDecision)) {
    const err = new Error(`Invalid decision; allowed: ${REVIEW_DECISIONS.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT sv.id, sv.seller_id, sv.status, sv.notes,
              s.user_id AS applicant_user_id, s.is_approved
       FROM seller_verification sv
       INNER JOIN sellers s ON s.id = sv.seller_id
       WHERE sv.id = ?
       FOR UPDATE`,
      [verificationId]
    );

    if (!rows.length) {
      const err = new Error('Seller verification application not found');
      err.statusCode = 404;
      throw err;
    }

    const row = rows[0];

    if (Number(row.applicant_user_id) === Number(reviewerUserId)) {
      const err = new Error(
        'Administrators cannot approve or reject their own seller application'
      );
      err.statusCode = 403;
      throw err;
    }

    if (row.status !== 'PENDING') {
      const err = new Error(
        `Seller application has already been reviewed (${row.status})`
      );
      err.statusCode = 409;
      throw err;
    }

    const existingNotes = typeof row.notes === 'string' ? row.notes.trim() : '';
    const reviewerNotes = typeof notes === 'string' ? notes.trim() : '';
    let finalNotes = row.notes ?? null;
    if (reviewerNotes) {
      finalNotes = existingNotes
        ? `${existingNotes}\n\n[Reviewer note]: ${reviewerNotes}`
        : reviewerNotes;
    }

    if (normalizedDecision === 'APPROVED') {
      const [roleRows] = await connection.query(
        'SELECT id FROM roles WHERE role_code = ? LIMIT 1',
        ['SELLER']
      );
      if (!roleRows.length) {
        throw new Error('SELLER role not found in roles table');
      }

      await connection.query(
        `UPDATE seller_verification
         SET status = 'APPROVED',
             reviewed_by = ?,
             reviewed_at = NOW(),
             notes = ?
         WHERE id = ? AND status = 'PENDING'`,
        [reviewerUserId, finalNotes, verificationId]
      );

      await connection.query(
        `UPDATE sellers
         SET is_approved = 1,
             is_active = 1,
             updated_at = NOW()
         WHERE id = ?`,
        [row.seller_id]
      );

      await connection.query(
        'INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)',
        [row.applicant_user_id, roleRows[0].id]
      );
    } else {
      await connection.query(
        `UPDATE seller_verification
         SET status = 'REJECTED',
             reviewed_by = ?,
             reviewed_at = NOW(),
             notes = ?
         WHERE id = ? AND status = 'PENDING'`,
        [reviewerUserId, finalNotes, verificationId]
      );

      await connection.query(
        `UPDATE sellers
         SET is_approved = 0,
             updated_at = NOW()
         WHERE id = ?`,
        [row.seller_id]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getSellerApplicationByIdForAdmin(verificationId, reviewerUserId);
}

module.exports = {
  VALID_VERIFICATION_STATUSES,
  REVIEW_DECISIONS,
  normalizeVerificationStatus,
  getMySellerApplication,
  submitSellerApplication,
  listSellerApplicationsForAdmin,
  getSellerApplicationByIdForAdmin,
  reviewSellerApplication,
};
