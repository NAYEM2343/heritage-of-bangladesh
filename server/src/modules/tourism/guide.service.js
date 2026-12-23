const pool = require('../../config/db');

const SORT_OPTIONS = {
  newest: 'g.created_at DESC, g.id DESC',
  rate_asc: 'g.daily_rate ASC, g.id ASC',
  rate_desc: 'g.daily_rate DESC, g.id DESC',
  experience_desc: 'g.experience_years DESC, g.id DESC',
};

function formatIsoDate(value) {
  if (!value) return null;
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return null;
}

function buildCoveredDistricts(primaryName, expertiseList) {
  const seen = new Set();
  const list = [];
  if (primaryName) {
    seen.add(primaryName);
    list.push(primaryName);
  }
  for (const item of expertiseList || []) {
    if (item?.district_name && !seen.has(item.district_name)) {
      seen.add(item.district_name);
      list.push(item.district_name);
    }
  }
  return list;
}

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

    const [availRows] = await pool.query(
      `SELECT guide_id, available_date
       FROM guide_availability
       WHERE guide_id IN (?) AND is_booked = 0 AND available_date >= CURDATE()
       ORDER BY available_date ASC`,
      [guideIds]
    );
    const availByGuide = new Map();
    for (const row of availRows || []) {
      const formatted = formatIsoDate(row.available_date);
      if (!formatted) continue;
      if (!availByGuide.has(row.guide_id)) availByGuide.set(row.guide_id, []);
      availByGuide.get(row.guide_id).push(formatted);
    }

    for (const guide of rows) {
      guide.expertise = expByGuide.get(guide.id) || [];
      guide.covered_districts = buildCoveredDistricts(guide.district_name, guide.expertise);
      guide.available_dates = availByGuide.get(guide.id) || [];
    }
  }

  return { guides: rows, total };
}

async function getPublicGuideById(id, { viewerUserId = null } = {}) {
  const includeContact = Boolean(viewerUserId);
  const contactSelect = includeContact ? ', g.user_id AS guide_user_id, u.email AS contact_email, u.phone AS contact_phone' : '';

  const [rows] = await pool.query(
    `SELECT g.id, g.primary_district_id, u.full_name AS guide_name, up.avatar_url,
            g.bio, g.languages, g.experience_years, g.daily_rate, g.is_verified,
            d.name AS district_name, d.slug AS district_slug,
            dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug${contactSelect}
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

  const raw = rows[0];
  const { contact_email, contact_phone, guide_user_id, ...guide } = raw;

  const [expRows] = await pool.query(
    `SELECT ge.id, ge.district_id, ge.specialty, d.name AS district_name
     FROM guide_expertise ge
     LEFT JOIN districts d ON d.id = ge.district_id
     WHERE ge.guide_id = ?
     ORDER BY ge.id ASC`,
    [id]
  );
  const [availRows] = await pool.query(
    `SELECT available_date
     FROM guide_availability
     WHERE guide_id = ? AND is_booked = 0 AND available_date >= CURDATE()
     ORDER BY available_date ASC`,
    [id]
  );

  guide.expertise = expRows || [];
  guide.covered_districts = buildCoveredDistricts(guide.district_name, guide.expertise);
  guide.available_dates = (availRows || [])
    .map((r) => formatIsoDate(r.available_date))
    .filter(Boolean);

  if (includeContact) {
    guide.contact = {
      email: contact_email || null,
      phone: contact_phone || null,
    };
    guide.contact_requires_auth = false;
    guide.is_own_profile =
      guide_user_id !== undefined && Number(guide_user_id) === Number(viewerUserId);
  } else {
    guide.contact = null;
    guide.contact_requires_auth = true;
    guide.is_own_profile = false;
  }

  return guide;
}

module.exports = {
  listPublicGuides,
  getPublicGuideById,
  SORT_OPTIONS,
};
