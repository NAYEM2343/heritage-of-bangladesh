const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const pool = require('../../config/db');
const { PRODUCT_UPLOADS_DIR } = require('../../middleware/upload.middleware');

const MAX_IMAGES_PER_PRODUCT = 8;

function slugifyTitle(text) {
  const base = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
  return base || 'product';
}

function resolveSafeProductImagePath(imageUrl) {
  if (typeof imageUrl !== 'string') return null;
  const match = imageUrl.match(/^\/uploads\/products\/([A-Za-z0-9._-]+)$/);
  if (!match) return null;
  const filename = match[1];
  if (filename.includes('..') || filename === '.' || filename === '..') {
    return null;
  }
  const resolved = path.resolve(PRODUCT_UPLOADS_DIR, filename);
  if (!resolved.startsWith(PRODUCT_UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function unlinkFilesSafely(pathsList) {
  for (const filePath of pathsList) {
    if (!filePath) continue;
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(PRODUCT_UPLOADS_DIR + path.sep)) continue;
    try {
      if (fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    } catch {
      // Best-effort cleanup for local uploads
    }
  }
}

async function generateUniqueSlug(connection, baseSlug, excludeProductId = null) {
  let candidate = baseSlug.slice(0, 180);
  let suffix = 2;

  while (suffix <= 50) {
    const sql = excludeProductId
      ? 'SELECT id FROM products WHERE slug = ? AND id <> ? LIMIT 1'
      : 'SELECT id FROM products WHERE slug = ? LIMIT 1';
    const params = excludeProductId ? [candidate, excludeProductId] : [candidate];
    const [rows] = await connection.query(sql, params);
    if (rows.length === 0) {
      return candidate;
    }
    const suffixText = `-${suffix}`;
    candidate = `${baseSlug.slice(0, 180 - suffixText.length)}${suffixText}`;
    suffix += 1;
  }

  const randomSuffix = `-${crypto.randomBytes(4).toString('hex')}`;
  return `${baseSlug.slice(0, 180 - randomSuffix.length)}${randomSuffix}`;
}

/**
 * Retrieve approved & active seller profile for the authenticated user,
 * including latest verification status.
 */
async function getApprovedSellerByUserId(userId) {
  const [rows] = await pool.query(
    `SELECT s.id,
            s.user_id,
            s.shop_name,
            s.origin_district_id,
            s.description,
            s.is_approved,
            s.is_active,
            s.created_at,
            s.updated_at,
            d.name AS origin_district_name,
            dv.name AS origin_division_name,
            sv.status AS verification_status,
            sv.business_registration_ref,
            sv.submitted_at,
            sv.reviewed_at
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
     WHERE s.user_id = ?
     LIMIT 1`,
    [userId]
  );

  if (!rows.length) return null;
  const seller = rows[0];
  return {
    id: seller.id,
    shop_name: seller.shop_name,
    origin_district_id: seller.origin_district_id,
    origin_district_name: seller.origin_district_name,
    origin_division_name: seller.origin_division_name,
    description: seller.description ?? null,
    is_approved: Boolean(seller.is_approved),
    is_active: Boolean(seller.is_active),
    verification_status:
      seller.verification_status || (seller.is_approved ? 'APPROVED' : 'PENDING'),
    business_registration_ref: seller.business_registration_ref ?? null,
    submitted_at: seller.submitted_at ?? null,
    reviewed_at: seller.reviewed_at ?? null,
    created_at: seller.created_at,
    updated_at: seller.updated_at,
  };
}

/**
 * List only the authenticated seller's own products plus summary counts.
 */
async function listSellerProducts(sellerId) {
  const [countsRows] = await pool.query(
    `SELECT COUNT(*) AS total_count,
            COALESCE(SUM(is_published = 1), 0) AS published_count,
            COALESCE(SUM(is_published = 0), 0) AS unpublished_count
     FROM products
     WHERE seller_id = ?`,
    [sellerId]
  );

  const [rows] = await pool.query(
    `SELECT p.id, p.seller_id, p.category_id, p.district_id, p.title, p.slug,
            p.description, p.price, p.stock_quantity, p.is_published,
            p.created_at, p.updated_at,
            pc.name AS category_name, pc.slug AS category_slug,
            d.name AS district_name, dv.name AS division_name,
            (SELECT pi.image_url
             FROM product_images pi
             WHERE pi.product_id = p.id
             ORDER BY pi.is_primary DESC, pi.id ASC
             LIMIT 1) AS primary_image_url,
            (SELECT COUNT(*)
             FROM product_images pi
             WHERE pi.product_id = p.id) AS image_count
     FROM products p
     INNER JOIN product_categories pc ON pc.id = p.category_id
     INNER JOIN districts d ON d.id = p.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     WHERE p.seller_id = ?
     ORDER BY p.updated_at DESC, p.id DESC`,
    [sellerId]
  );

  const counts = countsRows[0] || {};
  return {
    counts: {
      total: Number(counts.total_count || 0),
      published: Number(counts.published_count || 0),
      unpublished: Number(counts.unpublished_count || 0),
    },
    products: rows,
  };
}

/**
 * Get a single product strictly owned by sellerId, including all product images.
 */
async function getOwnedProductById(sellerId, productId) {
  const [rows] = await pool.query(
    `SELECT p.id, p.seller_id, p.category_id, p.district_id, p.title, p.slug,
            p.description, p.price, p.stock_quantity, p.is_published,
            p.created_at, p.updated_at,
            pc.name AS category_name, pc.slug AS category_slug,
            d.name AS district_name, dv.name AS division_name
     FROM products p
     INNER JOIN product_categories pc ON pc.id = p.category_id
     INNER JOIN districts d ON d.id = p.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     WHERE p.id = ? AND p.seller_id = ?
     LIMIT 1`,
    [productId, sellerId]
  );

  if (!rows.length) return null;

  const product = rows[0];
  const [images] = await pool.query(
    `SELECT id, product_id, image_url, is_primary
     FROM product_images
     WHERE product_id = ?
     ORDER BY is_primary DESC, id ASC`,
    [productId]
  );

  product.primary_image_url = images.length ? images[0].image_url : null;
  product.images = images;
  return product;
}

/**
 * Verify product ownership without loading full payload (used prior to file uploads).
 */
async function checkProductOwnership(sellerId, productId) {
  const [rows] = await pool.query(
    'SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1',
    [productId, sellerId]
  );
  return rows.length > 0;
}

/**
 * Create a new seller product. Always starts unpublished (is_published = 0).
 */
async function createSellerProduct(
  sellerId,
  { title, slug, description, price, stock_quantity, category_id, district_id }
) {
  const connection = await pool.getConnection();
  let createdId;

  try {
    await connection.beginTransaction();

    const [catRows] = await connection.query(
      'SELECT id FROM product_categories WHERE id = ? LIMIT 1',
      [category_id]
    );
    if (!catRows.length) {
      const err = new Error('Selected product category does not exist');
      err.statusCode = 400;
      throw err;
    }

    const [distRows] = await connection.query(
      'SELECT id FROM districts WHERE id = ? LIMIT 1',
      [district_id]
    );
    if (!distRows.length) {
      const err = new Error('Selected district does not exist');
      err.statusCode = 400;
      throw err;
    }

    const desiredSlug = slug ? slug : slugifyTitle(title);
    const uniqueSlug = await generateUniqueSlug(connection, desiredSlug);

    const [result] = await connection.query(
      `INSERT INTO products
       (seller_id, category_id, district_id, title, slug, description, price, stock_quantity, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [sellerId, category_id, district_id, title, uniqueSlug, description, price, stock_quantity]
    );

    createdId = result.insertId;
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      const dupErr = new Error('A product with this slug already exists');
      dupErr.statusCode = 409;
      throw dupErr;
    }
    throw error;
  } finally {
    connection.release();
  }

  return getOwnedProductById(sellerId, createdId);
}

/**
 * Update editable fields of a seller-owned product. Preserves existing is_published state.
 */
async function updateSellerProduct(
  sellerId,
  productId,
  { title, slug, description, price, stock_quantity, category_id, district_id }
) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.query(
      'SELECT id, slug FROM products WHERE id = ? AND seller_id = ? FOR UPDATE',
      [productId, sellerId]
    );
    if (!existingRows.length) {
      const err = new Error('Product not found');
      err.statusCode = 404;
      throw err;
    }

    const [catRows] = await connection.query(
      'SELECT id FROM product_categories WHERE id = ? LIMIT 1',
      [category_id]
    );
    if (!catRows.length) {
      const err = new Error('Selected product category does not exist');
      err.statusCode = 400;
      throw err;
    }

    const [distRows] = await connection.query(
      'SELECT id FROM districts WHERE id = ? LIMIT 1',
      [district_id]
    );
    if (!distRows.length) {
      const err = new Error('Selected district does not exist');
      err.statusCode = 400;
      throw err;
    }

    const baseSlug = slug ? slug : existingRows[0].slug || slugifyTitle(title);
    const uniqueSlug = await generateUniqueSlug(connection, baseSlug, productId);

    await connection.query(
      `UPDATE products
       SET category_id = ?,
           district_id = ?,
           title = ?,
           slug = ?,
           description = ?,
           price = ?,
           stock_quantity = ?,
           updated_at = NOW()
       WHERE id = ? AND seller_id = ?`,
      [
        category_id,
        district_id,
        title,
        uniqueSlug,
        description,
        price,
        stock_quantity,
        productId,
        sellerId,
      ]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      const dupErr = new Error('A product with this slug already exists');
      dupErr.statusCode = 409;
      throw dupErr;
    }
    throw error;
  } finally {
    connection.release();
  }

  return getOwnedProductById(sellerId, productId);
}

/**
 * Explicit seller-controlled publication toggle.
 * Validates seller status and required product details/price/stock before publishing.
 */
async function setSellerProductPublication(sellerId, productId, publish) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT p.id, p.title, p.slug, p.description, p.price, p.stock_quantity,
              p.category_id, p.district_id, p.is_published,
              s.is_approved, s.is_active
       FROM products p
       INNER JOIN sellers s ON s.id = p.seller_id
       WHERE p.id = ? AND p.seller_id = ?
       FOR UPDATE`,
      [productId, sellerId]
    );

    if (!rows.length) {
      const err = new Error('Product not found');
      err.statusCode = 404;
      throw err;
    }

    const product = rows[0];
    if (!product.is_approved || !product.is_active) {
      const err = new Error('Seller account must be approved and active');
      err.statusCode = 403;
      throw err;
    }

    if (publish) {
      const priceVal = Number(product.price);
      const stockVal = Number(product.stock_quantity);
      if (
        typeof product.title !== 'string' ||
        product.title.trim().length < 3 ||
        typeof product.slug !== 'string' ||
        !product.slug.trim() ||
        typeof product.description !== 'string' ||
        product.description.trim().length < 10 ||
        !product.category_id ||
        !product.district_id ||
        !Number.isFinite(priceVal) ||
        priceVal <= 0 ||
        !Number.isInteger(stockVal) ||
        stockVal < 0
      ) {
        const err = new Error(
          'Product must have a valid title, description, category, district, positive price, and non-negative stock before publishing'
        );
        err.statusCode = 400;
        throw err;
      }
    }

    await connection.query(
      `UPDATE products
       SET is_published = ?, updated_at = NOW()
       WHERE id = ? AND seller_id = ?`,
      [publish ? 1 : 0, productId, sellerId]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getOwnedProductById(sellerId, productId);
}

/**
 * Attach uploaded images (in server/src/uploads/products) to a seller-owned product.
 */
async function addProductImages(sellerId, productId, files) {
  const connection = await pool.getConnection();
  const uploadedPaths = files.map((f) => f.path);

  try {
    await connection.beginTransaction();

    const [productRows] = await connection.query(
      'SELECT id FROM products WHERE id = ? AND seller_id = ? FOR UPDATE',
      [productId, sellerId]
    );
    if (!productRows.length) {
      const err = new Error('Product not found');
      err.statusCode = 404;
      throw err;
    }

    const [existingImages] = await connection.query(
      'SELECT id, is_primary FROM product_images WHERE product_id = ? ORDER BY id ASC',
      [productId]
    );

    if (existingImages.length + files.length > MAX_IMAGES_PER_PRODUCT) {
      const err = new Error(
        `A product can have at most ${MAX_IMAGES_PER_PRODUCT} images`
      );
      err.statusCode = 400;
      throw err;
    }

    let hasPrimary = existingImages.some((img) => Boolean(img.is_primary));

    for (const file of files) {
      const imageUrl = `/uploads/products/${file.filename}`;
      const isPrimary = hasPrimary ? 0 : 1;
      hasPrimary = true;

      await connection.query(
        `INSERT INTO product_images (product_id, image_url, is_primary)
         VALUES (?, ?, ?)`,
        [productId, imageUrl, isPrimary]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    unlinkFilesSafely(uploadedPaths);
    throw error;
  } finally {
    connection.release();
  }

  return getOwnedProductById(sellerId, productId);
}

/**
 * Select a primary image for a seller-owned product.
 */
async function setPrimaryProductImage(sellerId, productId, imageId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [productRows] = await connection.query(
      'SELECT id FROM products WHERE id = ? AND seller_id = ? FOR UPDATE',
      [productId, sellerId]
    );
    if (!productRows.length) {
      const err = new Error('Product not found');
      err.statusCode = 404;
      throw err;
    }

    const [imgRows] = await connection.query(
      'SELECT id FROM product_images WHERE id = ? AND product_id = ? LIMIT 1',
      [imageId, productId]
    );
    if (!imgRows.length) {
      const err = new Error('Product image not found');
      err.statusCode = 404;
      throw err;
    }

    await connection.query(
      'UPDATE product_images SET is_primary = 0 WHERE product_id = ?',
      [productId]
    );
    await connection.query(
      'UPDATE product_images SET is_primary = 1 WHERE id = ? AND product_id = ?',
      [imageId, productId]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getOwnedProductById(sellerId, productId);
}

/**
 * Delete a product image owned by the seller and safely unlink only local product uploads.
 */
async function deleteProductImage(sellerId, productId, imageId) {
  const connection = await pool.getConnection();
  let fileToUnlink = null;

  try {
    await connection.beginTransaction();

    const [productRows] = await connection.query(
      'SELECT id FROM products WHERE id = ? AND seller_id = ? FOR UPDATE',
      [productId, sellerId]
    );
    if (!productRows.length) {
      const err = new Error('Product not found');
      err.statusCode = 404;
      throw err;
    }

    const [imgRows] = await connection.query(
      'SELECT id, image_url, is_primary FROM product_images WHERE id = ? AND product_id = ? LIMIT 1',
      [imageId, productId]
    );
    if (!imgRows.length) {
      const err = new Error('Product image not found');
      err.statusCode = 404;
      throw err;
    }

    const targetImage = imgRows[0];
    fileToUnlink = resolveSafeProductImagePath(targetImage.image_url);

    await connection.query(
      'DELETE FROM product_images WHERE id = ? AND product_id = ?',
      [imageId, productId]
    );

    if (targetImage.is_primary) {
      const [remaining] = await connection.query(
        'SELECT id FROM product_images WHERE product_id = ? ORDER BY id ASC LIMIT 1',
        [productId]
      );
      if (remaining.length > 0) {
        await connection.query(
          'UPDATE product_images SET is_primary = 1 WHERE id = ?',
          [remaining[0].id]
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

  if (fileToUnlink) {
    unlinkFilesSafely([fileToUnlink]);
  }

  return getOwnedProductById(sellerId, productId);
}

module.exports = {
  MAX_IMAGES_PER_PRODUCT,
  getApprovedSellerByUserId,
  listSellerProducts,
  getOwnedProductById,
  checkProductOwnership,
  createSellerProduct,
  updateSellerProduct,
  setSellerProductPublication,
  addProductImages,
  setPrimaryProductImage,
  deleteProductImage,
};
