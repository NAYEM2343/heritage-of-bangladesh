const pool = require('../../config/db');

const VALID_VERIFICATION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];
const REVIEW_DECISIONS = ['APPROVED', 'REJECTED'];

function normalizeVerificationStatus(status) {
  if (typeof status !== 'string') return null;
  const upper = status.trim().toUpperCase();
  return VALID_VERIFICATION_STATUSES.includes(upper) ? upper : null;
}

function formatGuideApplicationRow(row, reviewerUserId = null) {
  if (!row) return null;
  const result = {
    id: row.verification_id ?? row.id,
    guide_id: row.guide_id,
    primary_district_id: row.primary_district_id,
    district_name: row.district_name ?? null,
    division_id: row.division_id ?? null,
    division_name: row.division_name ?? null,
    bio: row.bio ?? '',
    languages: row.languages ?? '',
    experience_years: Number(row.experience_years ?? 0),
    daily_rate: Number(row.daily_rate ?? 0),
    document_reference: row.document_reference ?? '',
    notes: row.notes ?? null,
    status: row.status,
    is_verified: Boolean(row.is_verified),
    is_active: Boolean(row.is_active),
    submitted_at: row.submitted_at,
    reviewed_at: row.reviewed_at ?? null,
    reviewed_by: row.reviewed_by ?? null,
    reviewer_name: row.reviewer_name ?? null,
  };

  if (row.applicant_name !== undefined) {
    result.applicant_name = row.applicant_name;
  }
  if (row.has_guide_role !== undefined) {
    result.has_guide_role = Boolean(row.has_guide_role);
  }
  if (reviewerUserId !== null && row.applicant_user_id !== undefined) {
    result.is_self_application =
      Number(row.applicant_user_id) === Number(reviewerUserId);
  }

  return result;
}

async function attachGuideExpertise(guides) {
  if (!guides.length) return guides;
  const guideIds = guides.map((g) => g.guide_id);
  const [expRows] = await pool.query(
    `SELECT ge.id, ge.guide_id, ge.district_id, ge.specialty, d.name AS district_name
     FROM guide_expertise ge
     LEFT JOIN districts d ON d.id = ge.district_id
     WHERE ge.guide_id IN (?)
     ORDER BY ge.id ASC`,
    [guideIds]
  );

  const byGuide = new Map();
  for (const exp of expRows) {
    if (!byGuide.has(exp.guide_id)) byGuide.set(exp.guide_id, []);
    byGuide.get(exp.guide_id).push({
      id: exp.id,
      district_id: exp.district_id ?? null,
      district_name: exp.district_name ?? null,
      specialty: exp.specialty,
    });
  }

  for (const g of guides) {
    g.expertise = byGuide.get(g.guide_id) || [];
  }
  return guides;
}

/**
 * Retrieve the authenticated user's guide record and latest verification status.
 */
async function getMyGuideApplication(userId) {
  const [rows] = await pool.query(
    `SELECT g.id AS guide_id,
            g.primary_district_id,
            g.bio,
            g.languages,
            g.experience_years,
            g.daily_rate,
            g.is_verified,
            g.is_active,
            d.name AS district_name,
            dv.id AS division_id,
            dv.name AS division_name,
            gv.id AS verification_id,
            gv.document_reference,
            gv.notes,
            gv.status,
            gv.submitted_at,
            gv.reviewed_at,
            gv.reviewed_by,
            rv.full_name AS reviewer_name,
            EXISTS (
              SELECT 1
              FROM user_roles ur
              INNER JOIN roles r ON r.id = ur.role_id
              WHERE ur.user_id = g.user_id AND r.role_code = 'GUIDE'
            ) AS has_guide_role
     FROM guides g
     INNER JOIN districts d ON d.id = g.primary_district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     LEFT JOIN guide_verification gv ON gv.id = (
       SELECT gv2.id
       FROM guide_verification gv2
       WHERE gv2.guide_id = g.id
       ORDER BY gv2.id DESC
       LIMIT 1
     )
     LEFT JOIN users rv ON rv.id = gv.reviewed_by
     WHERE g.user_id = ?
     LIMIT 1`,
    [userId]
  );

  if (!rows.length) return null;
  const row = rows[0];
  if (!row.status) {
    row.status = row.is_verified ? 'APPROVED' : 'PENDING';
  }
  const formatted = formatGuideApplicationRow(row);
  await attachGuideExpertise([formatted]);
  return formatted;
}

async function validateDistrictIds(connection, districtIds) {
  const uniqueIds = [...new Set(districtIds.filter((id) => id != null))];
  if (!uniqueIds.length) return;
  const [rows] = await connection.query(
    'SELECT id FROM districts WHERE id IN (?)',
    [uniqueIds]
  );
  if (rows.length !== uniqueIds.length) {
    const err = new Error('Selected district does not exist');
    err.statusCode = 400;
    throw err;
  }
}

/**
 * Create a pending guide profile and verification application for an authenticated user.
 * Never grants GUIDE role or verified status prior to admin verification.
 */
async function submitGuideApplication(
  userId,
  {
    primary_district_id,
    bio,
    languages,
    experience_years,
    daily_rate,
    document_reference,
    notes,
    expertise = [],
  }
) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const districtIdsToCheck = [
      primary_district_id,
      ...expertise.map((item) => item.district_id),
    ];
    await validateDistrictIds(connection, districtIdsToCheck);

    const [existingGuides] = await connection.query(
      `SELECT g.id, g.is_verified,
              (SELECT gv.status
               FROM guide_verification gv
               WHERE gv.guide_id = g.id
               ORDER BY gv.id DESC
               LIMIT 1) AS verification_status
       FROM guides g
       WHERE g.user_id = ?
       FOR UPDATE`,
      [userId]
    );

    if (existingGuides.length > 0) {
      const existing = existingGuides[0];
      const currentStatus =
        existing.verification_status ||
        (existing.is_verified ? 'APPROVED' : 'PENDING');
      const err = new Error(
        `A guide application already exists for your account (status: ${currentStatus})`
      );
      err.statusCode = 409;
      throw err;
    }

    const [guideResult] = await connection.query(
      `INSERT INTO guides
       (user_id, primary_district_id, bio, languages, experience_years, daily_rate, is_verified, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 0, 1)`,
      [
        userId,
        primary_district_id,
        bio,
        languages,
        experience_years,
        daily_rate,
      ]
    );
    const guideId = guideResult.insertId;

    await connection.query(
      `INSERT INTO guide_verification
       (guide_id, document_reference, notes, status)
       VALUES (?, ?, ?, 'PENDING')`,
      [guideId, document_reference, notes || null]
    );

    for (const item of expertise) {
      await connection.query(
        `INSERT INTO guide_expertise (guide_id, district_id, specialty)
         VALUES (?, ?, ?)`,
        [guideId, item.district_id ?? null, item.specialty]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      const dupErr = new Error('A guide application already exists for your account');
      dupErr.statusCode = 409;
      throw dupErr;
    }
    throw error;
  } finally {
    connection.release();
  }

  return getMyGuideApplication(userId);
}

/**
 * Update a verified guide's own profile details and expertise without changing verification state.
 */
async function updateMyGuideProfile(
  guideId,
  userId,
  {
    primary_district_id,
    bio,
    languages,
    experience_years,
    daily_rate,
    is_active,
    expertise,
  }
) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      'SELECT id, user_id, is_verified FROM guides WHERE id = ? AND user_id = ? FOR UPDATE',
      [guideId, userId]
    );
    if (!rows.length) {
      const err = new Error('Guide profile not found');
      err.statusCode = 404;
      throw err;
    }
    if (!rows[0].is_verified) {
      const err = new Error('Only verified guides can manage a guide profile');
      err.statusCode = 403;
      throw err;
    }

    const districtIdsToCheck = [
      ...(primary_district_id !== undefined ? [primary_district_id] : []),
      ...(Array.isArray(expertise) ? expertise.map((item) => item.district_id) : []),
    ];
    await validateDistrictIds(connection, districtIdsToCheck);

    const fields = [];
    const values = [];
    if (primary_district_id !== undefined) {
      fields.push('primary_district_id = ?');
      values.push(primary_district_id);
    }
    if (bio !== undefined) {
      fields.push('bio = ?');
      values.push(bio);
    }
    if (languages !== undefined) {
      fields.push('languages = ?');
      values.push(languages);
    }
    if (experience_years !== undefined) {
      fields.push('experience_years = ?');
      values.push(experience_years);
    }
    if (daily_rate !== undefined) {
      fields.push('daily_rate = ?');
      values.push(daily_rate);
    }
    if (is_active !== undefined) {
      fields.push('is_active = ?');
      values.push(is_active ? 1 : 0);
    }

    if (fields.length > 0) {
      values.push(guideId, userId);
      await connection.query(
        `UPDATE guides SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND user_id = ?`,
        values
      );
    }

    if (expertise !== undefined) {
      await connection.query(
        'DELETE FROM guide_expertise WHERE guide_id = ?',
        [guideId]
      );
      for (const item of expertise) {
        await connection.query(
          `INSERT INTO guide_expertise (guide_id, district_id, specialty)
           VALUES (?, ?, ?)`,
          [guideId, item.district_id ?? null, item.specialty]
        );
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getMyGuideApplication(userId);
}

/**
 * List guide verification applications for ADMIN review without exposing private credentials.
 */
async function listGuideApplicationsForAdmin({
  status,
  q,
  limit = 20,
  offset = 0,
  reviewerUserId,
}) {
  const where = [];
  const params = [];

  if (status) {
    where.push('gv.status = ?');
    params.push(status);
  }
  if (q) {
    const pattern = `%${q}%`;
    where.push(
      '(u.full_name LIKE ? OR gv.document_reference LIKE ? OR g.languages LIKE ? OR d.name LIKE ?)'
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM guide_verification gv
     INNER JOIN guides g ON g.id = gv.guide_id
     INNER JOIN users u ON u.id = g.user_id
     INNER JOIN districts d ON d.id = g.primary_district_id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT gv.id AS verification_id,
            gv.guide_id,
            gv.document_reference,
            gv.notes,
            gv.status,
            gv.submitted_at,
            gv.reviewed_at,
            gv.reviewed_by,
            g.user_id AS applicant_user_id,
            g.primary_district_id,
            g.bio,
            g.languages,
            g.experience_years,
            g.daily_rate,
            g.is_verified,
            g.is_active,
            u.full_name AS applicant_name,
            d.name AS district_name,
            dv.id AS division_id,
            dv.name AS division_name,
            rv.full_name AS reviewer_name
     FROM guide_verification gv
     INNER JOIN guides g ON g.id = gv.guide_id
     INNER JOIN users u ON u.id = g.user_id
     INNER JOIN districts d ON d.id = g.primary_district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     LEFT JOIN users rv ON rv.id = gv.reviewed_by
     ${whereClause}
     ORDER BY FIELD(gv.status, 'PENDING', 'REJECTED', 'APPROVED'), gv.submitted_at DESC, gv.id DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  const applications = rows.map((row) =>
    formatGuideApplicationRow(row, reviewerUserId)
  );
  await attachGuideExpertise(applications);

  return {
    applications,
    total: Number(countRows[0]?.total || 0),
  };
}

/**
 * Retrieve a single guide verification application by verification ID for ADMIN review.
 */
async function getGuideApplicationByIdForAdmin(verificationId, reviewerUserId) {
  const [rows] = await pool.query(
    `SELECT gv.id AS verification_id,
            gv.guide_id,
            gv.document_reference,
            gv.notes,
            gv.status,
            gv.submitted_at,
            gv.reviewed_at,
            gv.reviewed_by,
            g.user_id AS applicant_user_id,
            g.primary_district_id,
            g.bio,
            g.languages,
            g.experience_years,
            g.daily_rate,
            g.is_verified,
            g.is_active,
            u.full_name AS applicant_name,
            d.name AS district_name,
            dv.id AS division_id,
            dv.name AS division_name,
            rv.full_name AS reviewer_name
     FROM guide_verification gv
     INNER JOIN guides g ON g.id = gv.guide_id
     INNER JOIN users u ON u.id = g.user_id
     INNER JOIN districts d ON d.id = g.primary_district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     LEFT JOIN users rv ON rv.id = gv.reviewed_by
     WHERE gv.id = ?
     LIMIT 1`,
    [verificationId]
  );

  if (!rows.length) return null;
  const formatted = formatGuideApplicationRow(rows[0], reviewerUserId);
  await attachGuideExpertise([formatted]);
  return formatted;
}

/**
 * Approve or reject a pending guide verification application inside a database transaction.
 * Grants GUIDE role only on approval; blocks self-review and repeated decisions.
 */
async function reviewGuideApplication(
  verificationId,
  reviewerUserId,
  { decision, notes }
) {
  const normalizedDecision =
    typeof decision === 'string' ? decision.trim().toUpperCase() : '';
  if (!REVIEW_DECISIONS.includes(normalizedDecision)) {
    const err = new Error(
      `Invalid decision; allowed: ${REVIEW_DECISIONS.join(', ')}`
    );
    err.statusCode = 400;
    throw err;
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT gv.id, gv.guide_id, gv.status, gv.notes,
              g.user_id AS applicant_user_id, g.is_verified
       FROM guide_verification gv
       INNER JOIN guides g ON g.id = gv.guide_id
       WHERE gv.id = ?
       FOR UPDATE`,
      [verificationId]
    );

    if (!rows.length) {
      const err = new Error('Guide verification application not found');
      err.statusCode = 404;
      throw err;
    }

    const row = rows[0];

    if (Number(row.applicant_user_id) === Number(reviewerUserId)) {
      const err = new Error(
        'Administrators cannot approve or reject their own guide application'
      );
      err.statusCode = 403;
      throw err;
    }

    if (row.status !== 'PENDING') {
      const err = new Error(
        `Guide application has already been reviewed (${row.status})`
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
        ['GUIDE']
      );
      if (!roleRows.length) {
        throw new Error('GUIDE role not found in roles table');
      }

      await connection.query(
        `UPDATE guide_verification
         SET status = 'APPROVED',
             reviewed_by = ?,
             reviewed_at = NOW(),
             notes = ?
         WHERE id = ? AND status = 'PENDING'`,
        [reviewerUserId, finalNotes, verificationId]
      );

      await connection.query(
        `UPDATE guides
         SET is_verified = 1,
             is_active = 1,
             updated_at = NOW()
         WHERE id = ?`,
        [row.guide_id]
      );

      await connection.query(
        'INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)',
        [row.applicant_user_id, roleRows[0].id]
      );
    } else {
      await connection.query(
        `UPDATE guide_verification
         SET status = 'REJECTED',
             reviewed_by = ?,
             reviewed_at = NOW(),
             notes = ?
         WHERE id = ? AND status = 'PENDING'`,
        [reviewerUserId, finalNotes, verificationId]
      );

      await connection.query(
        `UPDATE guides
         SET is_verified = 0,
             updated_at = NOW()
         WHERE id = ?`,
        [row.guide_id]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getGuideApplicationByIdForAdmin(verificationId, reviewerUserId);
}

module.exports = {
  VALID_VERIFICATION_STATUSES,
  REVIEW_DECISIONS,
  normalizeVerificationStatus,
  getMyGuideApplication,
  submitGuideApplication,
  updateMyGuideProfile,
  listGuideApplicationsForAdmin,
  getGuideApplicationByIdForAdmin,
  reviewGuideApplication,
};
