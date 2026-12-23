const pool = require('../../config/db');

const VALID_ACCOUNT_STATUSES = ['ACTIVE', 'SUSPENDED'];
const VALID_BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'DECLINED', 'CANCELLED', 'COMPLETED'];

function makeError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function isSafeImageUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return false;
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

async function listUsers({ q, role, account_status, limit = 20, offset = 0 }) {
  const where = [];
  const params = [];

  if (q) {
    const pattern = `%${q}%`;
    where.push('(u.full_name LIKE ? OR u.email LIKE ?)');
    params.push(pattern, pattern);
  }
  if (account_status) {
    where.push('u.account_status = ?');
    params.push(account_status);
  }
  if (role) {
    where.push(
      `EXISTS (
         SELECT 1
         FROM user_roles urf
         INNER JOIN roles rf ON rf.id = urf.role_id
         WHERE urf.user_id = u.id AND rf.role_code = ?
       )`
    );
    params.push(role);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM users u ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.account_status, u.created_at, u.updated_at,
            GROUP_CONCAT(DISTINCT r.role_code ORDER BY r.role_code SEPARATOR ',') AS role_codes
     FROM users u
     LEFT JOIN user_roles ur ON ur.user_id = u.id
     LEFT JOIN roles r ON r.id = ur.role_id
     ${whereClause}
     GROUP BY u.id
     ORDER BY u.created_at DESC, u.id DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  const users = rows.map((row) => ({
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone || null,
    account_status: row.account_status,
    roles: row.role_codes ? row.role_codes.split(',').filter(Boolean) : [],
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));

  return { users, total: Number(countRow?.total || 0) };
}

async function listRoles() {
  const [rows] = await pool.query(
    `SELECT id, role_code, role_name, description
     FROM roles
     ORDER BY role_code ASC`
  );
  return rows;
}

async function updateUserStatus(targetUserId, actorUserId, nextStatus) {
  const normalized = typeof nextStatus === 'string' ? nextStatus.trim().toUpperCase() : '';
  if (!VALID_ACCOUNT_STATUSES.includes(normalized)) {
    throw makeError(400, `Invalid account_status; allowed: ${VALID_ACCOUNT_STATUSES.join(', ')}`);
  }

  if (Number(targetUserId) === Number(actorUserId) && normalized === 'SUSPENDED') {
    throw makeError(400, 'Administrators cannot suspend their own account');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [users] = await connection.query(
      `SELECT id, account_status FROM users WHERE id = ? FOR UPDATE`,
      [targetUserId]
    );
    if (!users.length) {
      throw makeError(404, 'User not found');
    }

    if (normalized === 'SUSPENDED') {
      const [adminCheck] = await connection.query(
        `SELECT COUNT(DISTINCT u.id) AS other_admins
         FROM users u
         INNER JOIN user_roles ur ON ur.user_id = u.id
         INNER JOIN roles r ON r.id = ur.role_id
         WHERE r.role_code = 'ADMIN' AND u.account_status = 'ACTIVE' AND u.id <> ?`,
        [targetUserId]
      );
      const [isTargetAdmin] = await connection.query(
        `SELECT 1
         FROM user_roles ur
         INNER JOIN roles r ON r.id = ur.role_id
         WHERE ur.user_id = ? AND r.role_code = 'ADMIN'
         LIMIT 1`,
        [targetUserId]
      );
      if (isTargetAdmin.length > 0 && Number(adminCheck[0]?.other_admins || 0) < 1) {
        throw makeError(400, 'At least one active ADMIN account must remain');
      }
    }

    await connection.query(
      `UPDATE users SET account_status = ?, updated_at = NOW() WHERE id = ?`,
      [normalized, targetUserId]
    );

    const [updatedRows] = await connection.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.account_status, u.created_at, u.updated_at,
              GROUP_CONCAT(DISTINCT r.role_code ORDER BY r.role_code SEPARATOR ',') AS role_codes
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       WHERE u.id = ?
       GROUP BY u.id`,
      [targetUserId]
    );

    await connection.commit();
    const row = updatedRows[0];
    return {
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      phone: row.phone || null,
      account_status: row.account_status,
      roles: row.role_codes ? row.role_codes.split(',').filter(Boolean) : [],
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function updateUserRoles(targetUserId, actorUserId, roleCodes) {
  if (!Array.isArray(roleCodes) || roleCodes.length === 0) {
    throw makeError(400, 'roles must be a non-empty array of role codes');
  }

  const normalizedCodes = [...new Set(
    roleCodes.map((r) => (typeof r === 'string' ? r.trim().toUpperCase() : '')).filter(Boolean)
  )];
  if (normalizedCodes.length === 0) {
    throw makeError(400, 'At least one valid role code is required');
  }

  if (Number(targetUserId) === Number(actorUserId) && !normalizedCodes.includes('ADMIN')) {
    throw makeError(400, 'Administrators cannot remove their own ADMIN role');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [users] = await connection.query(
      `SELECT id, account_status FROM users WHERE id = ? FOR UPDATE`,
      [targetUserId]
    );
    if (!users.length) {
      throw makeError(404, 'User not found');
    }

    const [allRoles] = await connection.query(`SELECT id, role_code FROM roles`);
    const roleMap = new Map(allRoles.map((r) => [r.role_code.toUpperCase(), r.id]));
    const unknown = normalizedCodes.filter((code) => !roleMap.has(code));
    if (unknown.length > 0) {
      throw makeError(400, `Unknown role code(s): ${unknown.join(', ')}`);
    }

    if (!normalizedCodes.includes('ADMIN')) {
      const [otherAdmins] = await connection.query(
        `SELECT COUNT(DISTINCT u.id) AS count
         FROM users u
         INNER JOIN user_roles ur ON ur.user_id = u.id
         INNER JOIN roles r ON r.id = ur.role_id
         WHERE r.role_code = 'ADMIN' AND u.account_status = 'ACTIVE' AND u.id <> ?`,
        [targetUserId]
      );
      if (Number(otherAdmins[0]?.count || 0) < 1) {
        throw makeError(400, 'At least one active ADMIN account must remain');
      }
    }

    await connection.query(`DELETE FROM user_roles WHERE user_id = ?`, [targetUserId]);
    for (const code of normalizedCodes) {
      await connection.query(
        `INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)`,
        [targetUserId, roleMap.get(code)]
      );
    }

    const [updatedRows] = await connection.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.account_status, u.created_at, u.updated_at,
              GROUP_CONCAT(DISTINCT r.role_code ORDER BY r.role_code SEPARATOR ',') AS role_codes
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       WHERE u.id = ?
       GROUP BY u.id`,
      [targetUserId]
    );

    await connection.commit();
    const row = updatedRows[0];
    return {
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      phone: row.phone || null,
      account_status: row.account_status,
      roles: row.role_codes ? row.role_codes.split(',').filter(Boolean) : [],
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function listDestinations({ q, division_id, district_id, category_id, is_published, limit = 20, offset = 0 }) {
  const where = [];
  const params = [];

  if (q) {
    const pattern = `%${q}%`;
    where.push('(td.name LIKE ? OR td.slug LIKE ? OR td.description LIKE ?)');
    params.push(pattern, pattern, pattern);
  }
  if (division_id) {
    where.push('d.division_id = ?');
    params.push(division_id);
  }
  if (district_id) {
    where.push('td.district_id = ?');
    params.push(district_id);
  }
  if (category_id) {
    where.push('td.category_id = ?');
    params.push(category_id);
  }
  if (is_published === 1 || is_published === true) {
    where.push(`td.status = 'Published'`);
  } else if (is_published === 0 || is_published === false) {
    where.push(`td.status <> 'Published'`);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM tourist_destinations td
     INNER JOIN districts d ON d.id = td.district_id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT td.id, td.district_id, td.category_id, td.name, td.slug, td.description,
            td.best_season, td.entry_info, td.status, td.created_at, td.updated_at,
            d.name AS district_name, dv.id AS division_id, dv.name AS division_name,
            dc.name AS category_name, dc.slug AS category_slug,
            (SELECT di.image_url FROM destination_images di WHERE di.destination_id = td.id ORDER BY di.is_primary DESC, di.id ASC LIMIT 1) AS primary_image_url
     FROM tourist_destinations td
     INNER JOIN districts d ON d.id = td.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     INNER JOIN destination_categories dc ON dc.id = td.category_id
     ${whereClause}
     ORDER BY td.updated_at DESC, td.id DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  const destinations = rows.map((row) => ({
    ...row,
    is_published: row.status === 'Published' ? 1 : 0,
  }));

  return { destinations, total: Number(countRow?.total || 0) };
}

async function getDestinationById(id) {
  const [rows] = await pool.query(
    `SELECT td.id, td.district_id, td.category_id, td.name, td.slug, td.description,
            td.best_season, td.entry_info, td.status, td.created_at, td.updated_at,
            d.name AS district_name, dv.id AS division_id, dv.name AS division_name,
            dc.name AS category_name, dc.slug AS category_slug
     FROM tourist_destinations td
     INNER JOIN districts d ON d.id = td.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     INNER JOIN destination_categories dc ON dc.id = td.category_id
     WHERE td.id = ?
     LIMIT 1`,
    [id]
  );
  if (!rows.length) return null;

  const [images] = await pool.query(
    `SELECT id, destination_id, image_url, caption, is_primary
     FROM destination_images
     WHERE destination_id = ?
     ORDER BY is_primary DESC, id ASC`,
    [id]
  );

  return {
    ...rows[0],
    is_published: rows[0].status === 'Published' ? 1 : 0,
    images,
  };
}

function normalizeDestinationImages(images) {
  if (!Array.isArray(images)) return [];
  const cleaned = [];
  for (const img of images.slice(0, 20)) {
    const url = typeof img?.image_url === 'string' ? img.image_url.trim() : '';
    if (!url) continue;
    if (!isSafeImageUrl(url)) {
      throw makeError(400, `Invalid image URL: ${url}`);
    }
    const caption = typeof img?.caption === 'string' ? img.caption.trim().slice(0, 255) : null;
    cleaned.push({ image_url: url, caption: caption || null, is_primary: Boolean(img?.is_primary) });
  }
  if (cleaned.length > 0 && !cleaned.some((i) => i.is_primary)) {
    cleaned[0].is_primary = true;
  }
  let primarySeen = false;
  return cleaned.map((img) => {
    if (img.is_primary && !primarySeen) {
      primarySeen = true;
      return { ...img, is_primary: 1 };
    }
    return { ...img, is_primary: 0 };
  });
}

async function createDestination(payload) {
  const name = typeof payload?.name === 'string' ? payload.name.trim() : '';
  const description = typeof payload?.description === 'string' ? payload.description.trim() : '';
  const districtId = Number(payload?.district_id);
  const categoryId = Number(payload?.category_id);
  const rawSlug = typeof payload?.slug === 'string' && payload.slug.trim() ? payload.slug : name;
  const slug = slugify(rawSlug);
  const bestSeason = typeof payload?.best_season === 'string' ? payload.best_season.trim().slice(0, 100) : null;
  const entryInfo = typeof payload?.entry_info === 'string' ? payload.entry_info.trim().slice(0, 255) : null;
  const isPublished = payload?.is_published === undefined
    ? payload?.status === 'Published'
    : Boolean(payload.is_published);
  const status = isPublished ? 'Published' : 'Draft';

  if (!name || name.length > 180) throw makeError(400, 'Valid destination name is required');
  if (!slug) throw makeError(400, 'Valid destination slug is required');
  if (!description) throw makeError(400, 'Destination description is required');
  if (!Number.isInteger(districtId) || districtId <= 0) throw makeError(400, 'Valid district_id is required');
  if (!Number.isInteger(categoryId) || categoryId <= 0) throw makeError(400, 'Valid category_id is required');

  const images = normalizeDestinationImages(payload?.images);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [dup] = await connection.query(
      `SELECT id FROM tourist_destinations WHERE slug = ? LIMIT 1`,
      [slug]
    );
    if (dup.length) {
      throw makeError(409, 'A destination with that slug already exists');
    }

    const [dist] = await connection.query(`SELECT id FROM districts WHERE id = ? LIMIT 1`, [districtId]);
    if (!dist.length) throw makeError(400, 'Referenced district does not exist');

    const [cat] = await connection.query(`SELECT id FROM destination_categories WHERE id = ? LIMIT 1`, [categoryId]);
    if (!cat.length) throw makeError(400, 'Referenced category does not exist');

    const [res] = await connection.query(
      `INSERT INTO tourist_destinations (district_id, category_id, name, slug, description, best_season, entry_info, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [districtId, categoryId, name, slug, description, bestSeason || null, entryInfo || null, status]
    );
    const destinationId = res.insertId;

    for (const img of images) {
      await connection.query(
        `INSERT INTO destination_images (destination_id, image_url, caption, is_primary)
         VALUES (?, ?, ?, ?)`,
        [destinationId, img.image_url, img.caption, img.is_primary]
      );
    }

    await connection.commit();
    return getDestinationById(destinationId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function updateDestination(id, payload) {
  const name = typeof payload?.name === 'string' ? payload.name.trim() : '';
  const description = typeof payload?.description === 'string' ? payload.description.trim() : '';
  const districtId = Number(payload?.district_id);
  const categoryId = Number(payload?.category_id);
  const rawSlug = typeof payload?.slug === 'string' && payload.slug.trim() ? payload.slug : name;
  const slug = slugify(rawSlug);
  const bestSeason = typeof payload?.best_season === 'string' ? payload.best_season.trim().slice(0, 100) : null;
  const entryInfo = typeof payload?.entry_info === 'string' ? payload.entry_info.trim().slice(0, 255) : null;
  const isPublished = payload?.is_published === undefined
    ? payload?.status === 'Published'
    : Boolean(payload.is_published);
  const status = isPublished ? 'Published' : 'Draft';

  if (!name || name.length > 180) throw makeError(400, 'Valid destination name is required');
  if (!slug) throw makeError(400, 'Valid destination slug is required');
  if (!description) throw makeError(400, 'Destination description is required');
  if (!Number.isInteger(districtId) || districtId <= 0) throw makeError(400, 'Valid district_id is required');
  if (!Number.isInteger(categoryId) || categoryId <= 0) throw makeError(400, 'Valid category_id is required');

  const images = Array.isArray(payload?.images) ? normalizeDestinationImages(payload.images) : null;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.query(
      `SELECT id FROM tourist_destinations WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!existing.length) throw makeError(404, 'Destination not found');

    const [dup] = await connection.query(
      `SELECT id FROM tourist_destinations WHERE slug = ? AND id <> ? LIMIT 1`,
      [slug, id]
    );
    if (dup.length) throw makeError(409, 'Another destination already uses that slug');

    const [dist] = await connection.query(`SELECT id FROM districts WHERE id = ? LIMIT 1`, [districtId]);
    if (!dist.length) throw makeError(400, 'Referenced district does not exist');

    const [cat] = await connection.query(`SELECT id FROM destination_categories WHERE id = ? LIMIT 1`, [categoryId]);
    if (!cat.length) throw makeError(400, 'Referenced category does not exist');

    await connection.query(
      `UPDATE tourist_destinations
       SET district_id = ?, category_id = ?, name = ?, slug = ?, description = ?, best_season = ?, entry_info = ?, status = ?, updated_at = NOW()
       WHERE id = ?`,
      [districtId, categoryId, name, slug, description, bestSeason || null, entryInfo || null, status, id]
    );

    if (images !== null) {
      await connection.query(`DELETE FROM destination_images WHERE destination_id = ?`, [id]);
      for (const img of images) {
        await connection.query(
          `INSERT INTO destination_images (destination_id, image_url, caption, is_primary)
           VALUES (?, ?, ?, ?)`,
          [id, img.image_url, img.caption, img.is_primary]
        );
      }
    }

    await connection.commit();
    return getDestinationById(id);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function updateDestinationPublish(id, isPublished) {
  const status = isPublished ? 'Published' : 'Draft';
  const [res] = await pool.query(
    `UPDATE tourist_destinations SET status = ?, updated_at = NOW() WHERE id = ?`,
    [status, id]
  );
  if (!res.affectedRows) throw makeError(404, 'Destination not found');
  return getDestinationById(id);
}

async function deleteDestination(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.query(
      `SELECT id FROM tourist_destinations WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!existing.length) throw makeError(404, 'Destination not found');
    await connection.query(`DELETE FROM destination_images WHERE destination_id = ?`, [id]);
    await connection.query(`DELETE FROM tourist_destinations WHERE id = ?`, [id]);
    await connection.commit();
    return { deleted: true, id };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function listProducts({ q, category_id, seller_id, is_published, limit = 20, offset = 0 }) {
  const where = [];
  const params = [];

  if (q) {
    const pattern = `%${q}%`;
    where.push('(p.title LIKE ? OR p.slug LIKE ? OR s.shop_name LIKE ?)');
    params.push(pattern, pattern, pattern);
  }
  if (category_id) {
    where.push('p.category_id = ?');
    params.push(category_id);
  }
  if (seller_id) {
    where.push('p.seller_id = ?');
    params.push(seller_id);
  }
  if (is_published === 1 || is_published === true) {
    where.push('p.is_published = 1');
  } else if (is_published === 0 || is_published === false) {
    where.push('p.is_published = 0');
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM products p
     INNER JOIN sellers s ON s.id = p.seller_id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT p.id, p.seller_id, p.category_id, p.district_id, p.title, p.slug,
            p.price, p.stock_quantity, p.is_published, p.created_at, p.updated_at,
            s.shop_name, s.is_active AS seller_is_active,
            pc.name AS category_name, d.name AS district_name,
            (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.id ASC LIMIT 1) AS primary_image_url
     FROM products p
     INNER JOIN sellers s ON s.id = p.seller_id
     INNER JOIN product_categories pc ON pc.id = p.category_id
     INNER JOIN districts d ON d.id = p.district_id
     ${whereClause}
     ORDER BY p.is_published DESC, p.updated_at DESC, p.id DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return { products: rows, total: Number(countRow?.total || 0) };
}

async function updateProductPublish(id, isPublished) {
  const flag = isPublished ? 1 : 0;
  const [res] = await pool.query(
    `UPDATE products SET is_published = ?, updated_at = NOW() WHERE id = ?`,
    [flag, id]
  );
  if (!res.affectedRows) throw makeError(404, 'Product not found');

  const [rows] = await pool.query(
    `SELECT id, title, is_published, updated_at FROM products WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0];
}

async function deleteProduct(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.query(`SELECT id FROM products WHERE id = ? LIMIT 1`, [id]);
    if (!existing.length) throw makeError(404, 'Product not found');

    const [[orderRef]] = await connection.query(
      `SELECT COUNT(*) AS cnt FROM order_items WHERE product_id = ?`,
      [id]
    );
    if (Number(orderRef?.cnt || 0) > 0) {
      throw makeError(
        409,
        'This product is referenced by existing orders and cannot be deleted. Unpublish it instead.'
      );
    }

    await connection.query(`DELETE FROM product_images WHERE product_id = ?`, [id]);
    await connection.query(`DELETE FROM products WHERE id = ?`, [id]);
    await connection.commit();
    return { deleted: true, id };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function listSellersSummary() {
  const [rows] = await pool.query(
    `SELECT id, shop_name, is_approved, is_active
     FROM sellers
     ORDER BY shop_name ASC`
  );
  return rows;
}

async function updateSellerActive(sellerId, isActive) {
  const flag = isActive ? 1 : 0;
  const [res] = await pool.query(
    `UPDATE sellers SET is_active = ?, updated_at = NOW() WHERE id = ?`,
    [flag, sellerId]
  );
  if (!res.affectedRows) throw makeError(404, 'Seller not found');
  const [rows] = await pool.query(
    `SELECT id, shop_name, is_approved, is_active, updated_at FROM sellers WHERE id = ? LIMIT 1`,
    [sellerId]
  );
  return rows[0];
}

async function listVerifiedGuides({ q, division_id, district_id, is_active, limit = 20, offset = 0 }) {
  const where = ['g.is_verified = 1'];
  const params = [];

  if (q) {
    const pattern = `%${q}%`;
    where.push('(u.full_name LIKE ? OR u.email LIKE ? OR g.languages LIKE ?)');
    params.push(pattern, pattern, pattern);
  }
  if (division_id) {
    where.push('d.division_id = ?');
    params.push(division_id);
  }
  if (district_id) {
    where.push('g.primary_district_id = ?');
    params.push(district_id);
  }
  if (is_active === 1 || is_active === true) {
    where.push('g.is_active = 1');
  } else if (is_active === 0 || is_active === false) {
    where.push('g.is_active = 0');
  }

  const whereClause = `WHERE ${where.join(' AND ')}`;
  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM guides g
     INNER JOIN users u ON u.id = g.user_id
     INNER JOIN districts d ON d.id = g.primary_district_id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT g.id, g.user_id, g.primary_district_id, g.languages, g.experience_years,
            g.daily_rate, g.is_verified, g.is_active, g.created_at, g.updated_at,
            u.full_name, u.email, u.phone,
            d.name AS district_name, dv.id AS division_id, dv.name AS division_name,
            (SELECT COUNT(*) FROM guide_bookings gb WHERE gb.guide_id = g.id) AS bookings_count
     FROM guides g
     INNER JOIN users u ON u.id = g.user_id
     INNER JOIN districts d ON d.id = g.primary_district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     ${whereClause}
     ORDER BY g.is_active DESC, u.full_name ASC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return { guides: rows, total: Number(countRow?.total || 0) };
}

async function updateGuideActive(guideId, isActive) {
  const flag = isActive ? 1 : 0;
  const [res] = await pool.query(
    `UPDATE guides SET is_active = ?, updated_at = NOW() WHERE id = ?`,
    [flag, guideId]
  );
  if (!res.affectedRows) throw makeError(404, 'Guide not found');
  const [rows] = await pool.query(
    `SELECT id, user_id, is_verified, is_active, updated_at FROM guides WHERE id = ? LIMIT 1`,
    [guideId]
  );
  return rows[0];
}

async function listGuideBookings({ status, limit = 20, offset = 0 }) {
  const where = [];
  const params = [];

  if (status && status !== 'ALL') {
    where.push('gb.status = ?');
    params.push(status);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM guide_bookings gb ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT gb.id, gb.traveler_user_id, gb.guide_id, gb.district_id,
            gb.tour_start_date, gb.tour_end_date, gb.guests_count,
            gb.total_amount, gb.status, gb.special_requests, gb.created_at,
            tu.full_name AS traveler_name, tu.email AS traveler_email,
            gu.full_name AS guide_name,
            d.name AS district_name
     FROM guide_bookings gb
     INNER JOIN users tu ON tu.id = gb.traveler_user_id
     INNER JOIN guides g ON g.id = gb.guide_id
     INNER JOIN users gu ON gu.id = g.user_id
     INNER JOIN districts d ON d.id = gb.district_id
     ${whereClause}
     ORDER BY FIELD(gb.status, 'PENDING', 'CONFIRMED', 'COMPLETED', 'DECLINED', 'CANCELLED'), gb.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return { bookings: rows, total: Number(countRow?.total || 0) };
}

module.exports = {
  VALID_ACCOUNT_STATUSES,
  VALID_BOOKING_STATUSES,
  listUsers,
  listRoles,
  updateUserStatus,
  updateUserRoles,
  listDestinations,
  getDestinationById,
  createDestination,
  updateDestination,
  updateDestinationPublish,
  deleteDestination,
  listProducts,
  updateProductPublish,
  deleteProduct,
  listSellersSummary,
  updateSellerActive,
  listVerifiedGuides,
  updateGuideActive,
  listGuideBookings,
};
