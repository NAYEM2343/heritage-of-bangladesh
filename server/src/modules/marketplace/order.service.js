const crypto = require('crypto');
const pool = require('../../config/db');

const VALID_ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

const MAX_ORDER_NUMBER_RETRIES = 3;

function normalizeOrderStatus(status) {
  if (typeof status !== 'string') return null;
  const upper = status.trim().toUpperCase();
  return VALID_ORDER_STATUSES.includes(upper) ? upper : null;
}

function generateOrderNumber() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `HB-${y}${m}${d}-${rand}`;
}

function formatOrderSummary(row) {
  return {
    id: row.id,
    order_number: row.order_number,
    subtotal_amount: Number(row.subtotal_amount),
    shipping_fee: Number(row.shipping_fee),
    total_amount: Number(row.total_amount),
    order_status: row.order_status,
    placed_at: row.placed_at,
    updated_at: row.updated_at,
    item_count: Number(row.item_count || 0),
    total_quantity: Number(row.total_quantity || 0),
    shipping_recipient_name: row.recipient_name ?? null,
    shipping_district_name: row.shipping_district_name ?? null,
    shipping_division_name: row.shipping_division_name ?? null,
  };
}

function formatOrderItem(row) {
  return {
    id: row.id,
    product_id: row.product_id,
    seller_id: row.seller_id,
    product_slug: row.product_slug ?? null,
    shop_name: row.shop_name ?? null,
    primary_image_url: row.primary_image_url ?? null,
    product_title_snapshot: row.product_title_snapshot,
    unit_price_snapshot: Number(row.unit_price_snapshot),
    quantity: Number(row.quantity),
    line_total: Number(row.line_total),
  };
}

async function fetchShippingAddressForOrder(executor, orderId) {
  const [addrRows] = await executor.query(
    `SELECT sa.id,
            sa.recipient_name,
            sa.phone,
            sa.district_id,
            sa.address_line,
            sa.postal_code,
            d.name AS district_name,
            dv.name AS division_name
     FROM shipping_addresses sa
     INNER JOIN districts d ON d.id = sa.district_id
     INNER JOIN divisions dv ON dv.id = d.division_id
     WHERE sa.order_id = ?
     LIMIT 1`,
    [orderId]
  );

  return addrRows.length
    ? {
        id: addrRows[0].id,
        recipient_name: addrRows[0].recipient_name,
        phone: addrRows[0].phone,
        district_id: addrRows[0].district_id,
        district_name: addrRows[0].district_name,
        division_name: addrRows[0].division_name,
        address_line: addrRows[0].address_line,
        postal_code: addrRows[0].postal_code ?? null,
      }
    : null;
}

/**
 * Retrieve a single order owned by buyerUserId, including item snapshots and shipping address.
 * Returns null if the order does not exist or belongs to a different user.
 */
async function getOrderByIdForBuyer(buyerUserId, orderId, executor = pool) {
  const [orderRows] = await executor.query(
    `SELECT id,
            order_number,
            buyer_user_id,
            subtotal_amount,
            shipping_fee,
            total_amount,
            order_status,
            placed_at,
            updated_at
     FROM orders
     WHERE id = ? AND buyer_user_id = ?
     LIMIT 1`,
    [orderId, buyerUserId]
  );

  if (!orderRows.length) return null;
  const order = orderRows[0];

  const [itemRows] = await executor.query(
    `SELECT oi.id,
            oi.product_id,
            oi.seller_id,
            oi.product_title_snapshot,
            oi.unit_price_snapshot,
            oi.quantity,
            oi.line_total,
            p.slug AS product_slug,
            s.shop_name,
            (SELECT pi.image_url
             FROM product_images pi
             WHERE pi.product_id = oi.product_id
             ORDER BY pi.is_primary DESC, pi.id ASC
             LIMIT 1) AS primary_image_url
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     LEFT JOIN sellers s ON s.id = oi.seller_id
     WHERE oi.order_id = ?
     ORDER BY oi.id ASC`,
    [orderId]
  );

  const shippingAddress = await fetchShippingAddressForOrder(executor, orderId);

  const items = itemRows.map(formatOrderItem);

  return {
    id: order.id,
    order_number: order.order_number,
    subtotal_amount: Number(order.subtotal_amount),
    shipping_fee: Number(order.shipping_fee),
    total_amount: Number(order.total_amount),
    order_status: order.order_status,
    placed_at: order.placed_at,
    updated_at: order.updated_at,
    item_count: items.length,
    total_quantity: items.reduce((sum, i) => sum + i.quantity, 0),
    items,
    shipping_address: shippingAddress,
  };
}

/**
 * List orders belonging solely to buyerUserId with pagination.
 */
async function listOrdersForBuyer(
  buyerUserId,
  { order_status, limit = 20, offset = 0 } = {}
) {
  const where = ['o.buyer_user_id = ?'];
  const params = [buyerUserId];

  if (order_status) {
    where.push('o.order_status = ?');
    params.push(order_status);
  }

  const whereClause = `WHERE ${where.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM orders o
     ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT o.id,
            o.order_number,
            o.subtotal_amount,
            o.shipping_fee,
            o.total_amount,
            o.order_status,
            o.placed_at,
            o.updated_at,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
            (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS total_quantity,
            sa.recipient_name,
            d.name AS shipping_district_name,
            dv.name AS shipping_division_name
     FROM orders o
     LEFT JOIN shipping_addresses sa ON sa.order_id = o.id
     LEFT JOIN districts d ON d.id = sa.district_id
     LEFT JOIN divisions dv ON dv.id = d.division_id
     ${whereClause}
     ORDER BY o.placed_at DESC, o.id DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    orders: rows.map(formatOrderSummary),
    total: Number(countRows[0]?.total || 0),
  };
}

async function placeOrderAttempt(buyerUserId, shippingDetails) {
  const connection = await pool.getConnection();
  let createdOrderId;

  try {
    await connection.beginTransaction();

    // 1. Validate shipping district exists
    const [districtRows] = await connection.query(
      'SELECT id FROM districts WHERE id = ? LIMIT 1',
      [shippingDetails.district_id]
    );
    if (!districtRows.length) {
      const err = new Error('Selected shipping district does not exist');
      err.statusCode = 400;
      throw err;
    }

    // 2. Lock buyer cart and cart items
    const [cartRows] = await connection.query(
      'SELECT id FROM shopping_carts WHERE user_id = ? FOR UPDATE',
      [buyerUserId]
    );
    if (!cartRows.length) {
      const err = new Error('Your cart is empty');
      err.statusCode = 400;
      throw err;
    }
    const cartId = cartRows[0].id;

    const [cartItems] = await connection.query(
      `SELECT id, product_id, quantity
       FROM cart_items
       WHERE cart_id = ?
       ORDER BY product_id ASC
       FOR UPDATE`,
      [cartId]
    );
    if (!cartItems.length) {
      const err = new Error('Your cart is empty');
      err.statusCode = 400;
      throw err;
    }

    // 3. Lock referenced products and sellers in ascending product-ID order
    const productIds = cartItems.map((item) => item.product_id);
    const [productRows] = await connection.query(
      `SELECT p.id,
              p.seller_id,
              p.title,
              p.price,
              p.stock_quantity,
              p.is_published,
              s.user_id AS seller_user_id,
              s.is_approved AS seller_is_approved,
              s.is_active AS seller_is_active
       FROM products p
       INNER JOIN sellers s ON s.id = p.seller_id
       WHERE p.id IN (?)
       ORDER BY p.id ASC
       FOR UPDATE`,
      [productIds]
    );

    const productById = new Map(productRows.map((p) => [Number(p.id), p]));

    // 4 & 5. Validate availability, ownership, stock, and compute snapshots from DB values
    const orderLines = [];
    for (const cartItem of cartItems) {
      const product = productById.get(Number(cartItem.product_id));
      if (!product) {
        const err = new Error('One or more products in your cart no longer exist');
        err.statusCode = 404;
        throw err;
      }

      if (
        !product.is_published ||
        !product.seller_is_approved ||
        !product.seller_is_active
      ) {
        const err = new Error(
          `Product "${product.title}" is no longer available for purchase`
        );
        err.statusCode = 409;
        throw err;
      }

      if (Number(product.seller_user_id) === Number(buyerUserId)) {
        const err = new Error('You cannot place an order for your own product');
        err.statusCode = 403;
        throw err;
      }

      const quantity = Number(cartItem.quantity);
      const availableStock = Number(product.stock_quantity);
      if (quantity <= 0 || availableStock < quantity) {
        const err = new Error(
          `Insufficient stock for "${product.title}" (${availableStock} available)`
        );
        err.statusCode = 409;
        throw err;
      }

      const unitPrice = Number(product.price);
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        const err = new Error(`Invalid pricing on product "${product.title}"`);
        err.statusCode = 409;
        throw err;
      }

      const lineTotal = Number((unitPrice * quantity).toFixed(2));
      orderLines.push({
        product_id: Number(product.id),
        seller_id: Number(product.seller_id),
        product_title_snapshot: product.title,
        unit_price_snapshot: unitPrice,
        quantity,
        line_total: lineTotal,
      });
    }

    const subtotalAmount = Number(
      orderLines.reduce((sum, line) => sum + line.line_total, 0).toFixed(2)
    );
    const shippingFee = 0;
    const totalAmount = Number((subtotalAmount + shippingFee).toFixed(2));

    // 6. Insert order header
    const orderNumber = generateOrderNumber();
    const [orderRes] = await connection.query(
      `INSERT INTO orders
       (order_number, buyer_user_id, subtotal_amount, shipping_fee, total_amount, order_status)
       VALUES (?, ?, ?, ?, ?, 'PENDING')`,
      [orderNumber, buyerUserId, subtotalAmount, shippingFee, totalAmount]
    );
    createdOrderId = orderRes.insertId;

    // 7. Insert immutable item snapshots
    for (const line of orderLines) {
      await connection.query(
        `INSERT INTO order_items
         (order_id, product_id, seller_id, product_title_snapshot, unit_price_snapshot, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          createdOrderId,
          line.product_id,
          line.seller_id,
          line.product_title_snapshot,
          line.unit_price_snapshot,
          line.quantity,
          line.line_total,
        ]
      );
    }

    // 8. Insert 1:1 shipping address
    await connection.query(
      `INSERT INTO shipping_addresses
       (order_id, recipient_name, phone, district_id, address_line, postal_code)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        createdOrderId,
        shippingDetails.recipient_name,
        shippingDetails.phone,
        shippingDetails.district_id,
        shippingDetails.address_line,
        shippingDetails.postal_code || null,
      ]
    );

    // 9. Guarded stock decrement (cannot go negative)
    for (const line of orderLines) {
      const [stockRes] = await connection.query(
        `UPDATE products
         SET stock_quantity = stock_quantity - ?,
             updated_at = NOW()
         WHERE id = ? AND stock_quantity >= ?`,
        [line.quantity, line.product_id, line.quantity]
      );
      if (!stockRes || stockRes.affectedRows !== 1) {
        const err = new Error(
          `Insufficient stock for "${line.product_title_snapshot}"`
        );
        err.statusCode = 409;
        throw err;
      }
    }

    // 10. Clear cart items only after all order writes & stock decrements succeed
    await connection.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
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

  return getOrderByIdForBuyer(buyerUserId, createdOrderId);
}

/**
 * Place an order from the authenticated buyer's cart, retrying cleanly if an order_number collides.
 */
async function placeOrder(buyerUserId, shippingDetails) {
  let attempt = 0;
  while (attempt < MAX_ORDER_NUMBER_RETRIES) {
    attempt += 1;
    try {
      return await placeOrderAttempt(buyerUserId, shippingDetails);
    } catch (error) {
      const isOrderNumberCollision =
        error?.code === 'ER_DUP_ENTRY' &&
        typeof error?.message === 'string' &&
        error.message.includes('uq_orders_number');
      if (isOrderNumberCollision && attempt < MAX_ORDER_NUMBER_RETRIES) {
        continue;
      }
      throw error;
    }
  }
  throw new Error('Failed to generate a unique order number');
}

module.exports = {
  VALID_ORDER_STATUSES,
  normalizeOrderStatus,
  generateOrderNumber,
  formatOrderItem,
  fetchShippingAddressForOrder,
  placeOrder,
  listOrdersForBuyer,
  getOrderByIdForBuyer,
};
