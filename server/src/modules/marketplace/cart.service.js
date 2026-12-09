const pool = require('../../config/db');

function computeAvailability(row) {
  if (!row.is_published) {
    return { is_available: false, availability_status: 'UNPUBLISHED' };
  }
  if (!row.seller_is_approved || !row.seller_is_active) {
    return { is_available: false, availability_status: 'SELLER_UNAVAILABLE' };
  }
  if (Number(row.stock_quantity) <= 0) {
    return { is_available: false, availability_status: 'OUT_OF_STOCK' };
  }
  if (Number(row.quantity) > Number(row.stock_quantity)) {
    return { is_available: false, availability_status: 'INSUFFICIENT_STOCK' };
  }
  return { is_available: true, availability_status: 'AVAILABLE' };
}

function formatCartItem(row) {
  const unitPrice = Number(row.unit_price);
  const quantity = Number(row.quantity);
  const lineTotal = Number((unitPrice * quantity).toFixed(2));
  const { is_available, availability_status } = computeAvailability(row);

  return {
    id: row.id,
    product_id: row.product_id,
    title: row.title,
    slug: row.slug,
    unit_price: unitPrice,
    quantity,
    stock_quantity: Number(row.stock_quantity),
    primary_image_url: row.primary_image_url ?? null,
    shop_name: row.shop_name,
    category_name: row.category_name,
    district_name: row.district_name,
    line_total: lineTotal,
    is_available,
    availability_status,
    added_at: row.added_at,
  };
}

function emptyCartResponse() {
  return {
    cart_id: null,
    items: [],
    item_count: 0,
    total_quantity: 0,
    subtotal_amount: 0,
    has_unavailable_items: false,
    updated_at: null,
  };
}

/**
 * Retrieve the authenticated user's cart without creating empty cart rows.
 */
async function getCart(userId, executor = pool) {
  const [carts] = await executor.query(
    'SELECT id, updated_at FROM shopping_carts WHERE user_id = ? LIMIT 1',
    [userId]
  );

  if (!carts.length) {
    return emptyCartResponse();
  }

  const cart = carts[0];

  const [rows] = await executor.query(
    `SELECT ci.id,
            ci.product_id,
            ci.quantity,
            ci.added_at,
            p.title,
            p.slug,
            p.price AS unit_price,
            p.stock_quantity,
            p.is_published,
            s.shop_name,
            s.is_approved AS seller_is_approved,
            s.is_active AS seller_is_active,
            pc.name AS category_name,
            d.name AS district_name,
            (SELECT pi.image_url
             FROM product_images pi
             WHERE pi.product_id = p.id
             ORDER BY pi.is_primary DESC, pi.id ASC
             LIMIT 1) AS primary_image_url
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     INNER JOIN sellers s ON s.id = p.seller_id
     INNER JOIN product_categories pc ON pc.id = p.category_id
     INNER JOIN districts d ON d.id = p.district_id
     WHERE ci.cart_id = ?
     ORDER BY ci.added_at DESC, ci.id DESC`,
    [cart.id]
  );

  const items = rows.map(formatCartItem);
  const subtotalAmount = Number(
    items.reduce((sum, item) => sum + item.line_total, 0).toFixed(2)
  );
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const hasUnavailableItems = items.some((item) => !item.is_available);

  return {
    cart_id: cart.id,
    items,
    item_count: items.length,
    total_quantity: totalQuantity,
    subtotal_amount: subtotalAmount,
    has_unavailable_items: hasUnavailableItems,
    updated_at: cart.updated_at,
  };
}

/**
 * Add a published product from an approved, active seller to the user's cart.
 * Uses transactional row locking to enforce stock limits and prevent self-purchase.
 */
async function addItem(userId, { product_id, quantity }) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [productRows] = await connection.query(
      `SELECT p.id, p.title, p.price, p.stock_quantity, p.is_published,
              s.id AS seller_id, s.user_id AS seller_user_id,
              s.is_approved AS seller_is_approved, s.is_active AS seller_is_active
       FROM products p
       INNER JOIN sellers s ON s.id = p.seller_id
       WHERE p.id = ?
       FOR UPDATE`,
      [product_id]
    );

    if (!productRows.length) {
      const err = new Error('Product not found');
      err.statusCode = 404;
      throw err;
    }

    const product = productRows[0];

    if (!product.is_published || !product.seller_is_approved || !product.seller_is_active) {
      const err = new Error('Product is not available for purchase');
      err.statusCode = 400;
      throw err;
    }

    if (Number(product.seller_user_id) === Number(userId)) {
      const err = new Error('You cannot add your own product to your cart');
      err.statusCode = 403;
      throw err;
    }

    const availableStock = Number(product.stock_quantity);
    if (availableStock <= 0) {
      const err = new Error('Product is currently out of stock');
      err.statusCode = 409;
      throw err;
    }

    await connection.query(
      'INSERT IGNORE INTO shopping_carts (user_id) VALUES (?)',
      [userId]
    );

    const [cartRows] = await connection.query(
      'SELECT id FROM shopping_carts WHERE user_id = ? FOR UPDATE',
      [userId]
    );
    const cartId = cartRows[0].id;

    const [existingRows] = await connection.query(
      'SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? FOR UPDATE',
      [cartId, product_id]
    );

    const existingQty = existingRows.length ? Number(existingRows[0].quantity) : 0;
    const resultingQty = existingQty + quantity;

    if (resultingQty > availableStock) {
      const err = new Error(
        `Requested quantity exceeds available stock (${availableStock} available)`
      );
      err.statusCode = 409;
      throw err;
    }

    if (existingRows.length > 0) {
      await connection.query(
        'UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id = ?',
        [resultingQty, existingRows[0].id, cartId]
      );
    } else {
      await connection.query(
        'INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)',
        [cartId, product_id, resultingQty]
      );
    }

    await connection.query(
      'UPDATE shopping_carts SET updated_at = NOW() WHERE id = ?',
      [cartId]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getCart(userId);
}

/**
 * Update quantity of a cart item strictly owned by the authenticated user.
 */
async function updateItemQuantity(userId, itemId, quantity) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT ci.id,
              ci.cart_id,
              ci.product_id,
              p.stock_quantity,
              p.is_published,
              s.user_id AS seller_user_id,
              s.is_approved AS seller_is_approved,
              s.is_active AS seller_is_active
       FROM cart_items ci
       INNER JOIN shopping_carts sc ON sc.id = ci.cart_id
       INNER JOIN products p ON p.id = ci.product_id
       INNER JOIN sellers s ON s.id = p.seller_id
       WHERE ci.id = ? AND sc.user_id = ?
       FOR UPDATE`,
      [itemId, userId]
    );

    if (!rows.length) {
      const err = new Error('Cart item not found');
      err.statusCode = 404;
      throw err;
    }

    const row = rows[0];

    if (!row.is_published || !row.seller_is_approved || !row.seller_is_active) {
      const err = new Error('Product is no longer available for purchase');
      err.statusCode = 400;
      throw err;
    }

    if (Number(row.seller_user_id) === Number(userId)) {
      const err = new Error('You cannot purchase your own product');
      err.statusCode = 403;
      throw err;
    }

    const availableStock = Number(row.stock_quantity);
    if (quantity > availableStock) {
      const err = new Error(
        availableStock <= 0
          ? 'Product is currently out of stock'
          : `Requested quantity exceeds available stock (${availableStock} available)`
      );
      err.statusCode = 409;
      throw err;
    }

    await connection.query(
      'UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id = ?',
      [quantity, itemId, row.cart_id]
    );

    await connection.query(
      'UPDATE shopping_carts SET updated_at = NOW() WHERE id = ?',
      [row.cart_id]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getCart(userId);
}

/**
 * Remove a cart item owned by the authenticated user.
 */
async function removeItem(userId, itemId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT ci.id, ci.cart_id
       FROM cart_items ci
       INNER JOIN shopping_carts sc ON sc.id = ci.cart_id
       WHERE ci.id = ? AND sc.user_id = ?
       FOR UPDATE`,
      [itemId, userId]
    );

    if (!rows.length) {
      const err = new Error('Cart item not found');
      err.statusCode = 404;
      throw err;
    }

    await connection.query(
      'DELETE FROM cart_items WHERE id = ? AND cart_id = ?',
      [itemId, rows[0].cart_id]
    );

    await connection.query(
      'UPDATE shopping_carts SET updated_at = NOW() WHERE id = ?',
      [rows[0].cart_id]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getCart(userId);
}

/**
 * Remove all items from the authenticated user's cart without creating a cart row if none exists.
 */
async function clearCart(userId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [carts] = await connection.query(
      'SELECT id FROM shopping_carts WHERE user_id = ? FOR UPDATE',
      [userId]
    );

    if (carts.length > 0) {
      await connection.query('DELETE FROM cart_items WHERE cart_id = ?', [
        carts[0].id,
      ]);
      await connection.query(
        'UPDATE shopping_carts SET updated_at = NOW() WHERE id = ?',
        [carts[0].id]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getCart(userId);
}

module.exports = {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart,
};
