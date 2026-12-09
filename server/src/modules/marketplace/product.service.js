const pool = require('../../config/db');

const SORT_OPTIONS = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id DESC',
  title_asc: 'p.title ASC, p.id ASC',
};

/**
 * List product categories along with count of publicly available products.
 */
async function listCategories() {
  const [rows] = await pool.query(
    `SELECT pc.id, pc.name, pc.slug,
            (SELECT COUNT(*)
             FROM products p
             INNER JOIN sellers s ON s.id = p.seller_id
             WHERE p.category_id = pc.id
               AND p.is_published = 1
               AND s.is_approved = 1
               AND s.is_active = 1) AS published_count
     FROM product_categories pc
     ORDER BY pc.name ASC, pc.id ASC`
  );
  return rows;
}

/**
 * List published marketplace products from approved, active sellers.
 * Never exposes seller user_id or private contact credentials.
 */
async function listPublishedProducts({
  category_id,
  district_id,
  division_id,
  seller_id,
  in_stock,
  min_price,
  max_price,
  q,
  sort = 'newest',
  limit = 20,
  offset = 0,
}) {
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;
  const where = ['p.is_published = 1', 's.is_approved = 1', 's.is_active = 1'];
  const params = [];

  if (category_id) {
    where.push('p.category_id = ?');
    params.push(category_id);
  }
  if (district_id) {
    where.push('p.district_id = ?');
    params.push(district_id);
  }
  if (division_id) {
    where.push('d.division_id = ?');
    params.push(division_id);
  }
  if (seller_id) {
    where.push('p.seller_id = ?');
    params.push(seller_id);
  }
  if (in_stock) {
    where.push('p.stock_quantity > 0');
  }
  if (min_price !== undefined) {
    where.push('p.price >= ?');
    params.push(min_price);
  }
  if (max_price !== undefined) {
    where.push('p.price <= ?');
    params.push(max_price);
  }
  if (q) {
    const pattern = `%${q}%`;
    where.push('(p.title LIKE ? OR p.description LIKE ? OR s.shop_name LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const whereClause = `WHERE ${where.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM products p
     INNER JOIN sellers s ON s.id = p.seller_id
     INNER JOIN districts d ON d.id = p.district_id
     ${whereClause}`,
    params
  );
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `SELECT p.id, p.seller_id, p.category_id, p.district_id, p.title, p.slug,
            p.description, p.price, p.stock_quantity, p.is_published,
            s.shop_name,
            pc.name AS category_name, pc.slug AS category_slug,
            d.name AS district_name, d.slug AS district_slug,
            dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug,
            (SELECT pi.image_url
             FROM product_images pi
             WHERE pi.product_id = p.id
             ORDER BY pi.is_primary DESC, pi.id ASC
             LIMIT 1) AS primary_image_url
     FROM products p
     INNER JOIN sellers s ON s.id = p.seller_id
     INNER JOIN product_categories pc ON pc.id = p.category_id
     INNER JOIN districts d ON d.id = p.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return { products: rows, total };
}

async function fetchPublishedProductDetail(whereSql, param) {
  const [rows] = await pool.query(
    `SELECT p.id, p.seller_id, p.category_id, p.district_id, p.title, p.slug,
            p.description, p.price, p.stock_quantity, p.is_published,
            s.shop_name, s.description AS seller_description,
            s.origin_district_id AS seller_origin_district_id,
            sd.name AS seller_origin_district_name,
            pc.name AS category_name, pc.slug AS category_slug,
            d.name AS district_name, d.slug AS district_slug,
            dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug
     FROM products p
     INNER JOIN sellers s ON s.id = p.seller_id
     LEFT JOIN districts sd ON sd.id = s.origin_district_id
     INNER JOIN product_categories pc ON pc.id = p.category_id
     INNER JOIN districts d ON d.id = p.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     WHERE ${whereSql} AND p.is_published = 1 AND s.is_approved = 1 AND s.is_active = 1
     LIMIT 1`,
    [param]
  );

  if (!rows.length) return null;

  const product = rows[0];
  const [images] = await pool.query(
    `SELECT id, image_url, is_primary
     FROM product_images
     WHERE product_id = ?
     ORDER BY is_primary DESC, id ASC`,
    [product.id]
  );
  product.primary_image_url = images.length ? images[0].image_url : null;
  product.images = images;
  return product;
}

/**
 * Get a single published product by ID from an approved, active seller,
 * including all associated product images.
 */
async function getPublishedProductById(id) {
  return fetchPublishedProductDetail('p.id = ?', id);
}

/**
 * Get a single published product by slug from an approved, active seller,
 * including all associated product images.
 */
async function getPublishedProductBySlug(slug) {
  return fetchPublishedProductDetail('p.slug = ?', slug);
}

module.exports = {
  listCategories,
  listPublishedProducts,
  getPublishedProductById,
  getPublishedProductBySlug,
  SORT_OPTIONS,
};
