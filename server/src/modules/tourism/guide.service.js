const pool = require('../../config/db');

const SORT_OPTIONS = {
  newest: 'g.created_at DESC, g.id DESC',
  rate_asc: 'g.daily_rate ASC, g.id ASC',
  rate_desc: 'g.daily_rate DESC, g.id DESC',
  experience_desc: 'g.experience_years DESC, g.id DESC',
};

/**
 * List verified, active tour guides with optional district, division, language, rate, and keyword filters.
 * Excludes sensitive user credentials (email, phone, password_hash).
 */
async function listPublicGuides({
  district_id,
  division_id,
  language,
  max_rate,
  q,
  sort = 'newest',
  limit = 20,
  offset = 0,
}) {
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;
  const where = ['g.is_verified = 1', 'g.is_active = 1', 'u.account_status = "ACTIVE"'];
  const params = [];

  if (district_id) {
    where.push(
      '(g.primary_district_id = ? OR EXISTS (SELECT 1 FROM guide_expertise ge WHERE ge.guide_id = g.id AND ge.district_id = ?))'
    );
    params.push(district_id, district_id);
  }

  if (division_id) {
    where.push('d.division_id = ?');
    params.push(division_id);
  }

  if (language) {
    where.push('g.languages LIKE ?');
    params.push(`%${language}%`);
  }

  if (max_rate !== undefined) {
    where.push('g.daily_rate <= ?');
    params.push(max_rate);
  }

  if (q) {
    const pattern = `%${q}%`;
    where.push(
      `(u.full_name LIKE ? OR g.bio LIKE ? OR g.languages LIKE ? OR d.name LIKE ? OR EXISTS (
        SELECT 1 FROM guide_expertise ge WHERE ge.guide_id = g.id AND ge.specialty LIKE ?
      ))`
    );
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  const whereClause = `WHERE ${where.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM guides g
     INNER JOIN users u ON u.id = g.user_id
     INNER JOIN districts d ON d.id = g.primary_district_id
     ${whereClause}`,
    params
  );
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `SELECT g.id, g.primary_district_id, u.full_name AS guide_name, up.avatar_url,
            g.bio, g.languages, g.experience_years, g.daily_rate, g.is_verified,
            d.name AS district_name, d.slug AS district_slug,
            dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug
     FROM guides g
     INNER JOIN users u ON u.id = g.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     INNER JOIN districts d ON d.id = g.primary_district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  if (rows.length > 0) {
    const guideIds = rows.map((r) => r.id);
    const [expRows] = await pool.query(
      `SELECT ge.id, ge.guide_id, ge.district_id, ge.specialty, d.name AS district_name
       FROM guide_expertise ge
       LEFT JOIN districts d ON d.id = ge.district_id
       WHERE ge.guide_id IN (?)
       ORDER BY ge.id ASC`,
      [guideIds]
    );
    const expByGuide = new Map();
    for (const exp of expRows) {
      if (!expByGuide.has(exp.guide_id)) expByGuide.set(exp.guide_id, []);
      expByGuide.get(exp.guide_id).push({
        id: exp.id,
        district_id: exp.district_id,
        district_name: exp.district_name,
        specialty: exp.specialty,
      });
    }
    for (const guide of rows) {
      guide.expertise = expByGuide.get(guide.id) || [];
    }
  }

  return { guides: rows, total };
}

/**
 * Get a single verified, active tour guide by ID.
 */
async function getPublicGuideById(id) {
  const [rows] = await pool.query(
    `SELECT g.id, g.primary_district_id, u.full_name AS guide_name, up.avatar_url,
            g.bio, g.languages, g.experience_years, g.daily_rate, g.is_verified,
            d.name AS district_name, d.slug AS district_slug,
            dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug
     FROM guides g
     INNER JOIN users u ON u.id = g.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     INNER JOIN districts d ON d.id = g.primary_district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     WHERE g.id = ? AND g.is_verified = 1 AND g.is_active = 1 AND u.account_status = "ACTIVE"
     LIMIT 1`,
    [id]
  );

  if (!rows.length) return null;

  const guide = rows[0];
  const [expRows] = await pool.query(
    `SELECT ge.id, ge.district_id, ge.specialty, d.name AS district_name
     FROM guide_expertise ge
     LEFT JOIN districts d ON d.id = ge.district_id
     WHERE ge.guide_id = ?
     ORDER BY ge.id ASC`,
    [id]
  );
  guide.expertise = expRows;
  return guide;
}

module.exports = {
  listPublicGuides,
  getPublicGuideById,
  SORT_OPTIONS,
};
