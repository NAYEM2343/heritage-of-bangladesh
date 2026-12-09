const pool = require('../../config/db');
const orderService = require('./order.service');

const FULFILLMENT_TRANSITIONS = Object.freeze({
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
});

const CUSTOMER_CANCEL_TRANSITIONS = Object.freeze({
  PENDING: ['CANCELLED'],
  CONFIRMED: [],
  PROCESSING: [],
  SHIPPED: [],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
});

function formatSellerOrderSummary(row) {
  return {
    id: row.id,
    order_number: row.order_number,
    order_status: row.order_status,
    placed_at: row.placed_at,
    updated_at: row.updated_at,
    seller_item_count: Number(row.seller_item_count || 0),
    seller_total_quantity: Number(row.seller_total_quantity || 0),
    seller_subtotal_amount: Number(Number(row.seller_subtotal_amount || 0).toFixed(2)),
    is_multi_seller: Number(row.distinct_seller_count || 0) > 1,
    shipping_recipient_name: row.shipping_recipient_name ?? null,
    shipping_district_name: row.shipping_district_name ?? null,
    shipping_division_name: row.shipping_division_name ?? null,
  };
}

function formatAdminOrderSummary(row) {
  const sellerCount = Number(row.seller_count || 0);
  return {
    id: row.id,
    order_number: row.order_number,
    buyer_user_id: row.buyer_user_id,
    buyer_name: row.buyer_name ?? null,
    buyer_email: row.buyer_email ?? null,
    subtotal_amount: Number(row.subtotal_amount),
    shipping_fee: Number(row.shipping_fee),
    total_amount: Number(row.total_amount),
    order_status: row.order_status,
    placed_at: row.placed_at,
    updated_at: row.updated_at,
    item_count: Number(row.item_count || 0),
    total_quantity: Number(row.total_quantity || 0),
    seller_count: sellerCount,
    is_multi_seller: sellerCount > 1,
    shipping_recipient_name: row.shipping_recipient_name ?? null,
    shipping_phone: row.shipping_phone ?? null,
    shipping_district_name: row.shipping_district_name ?? null,
    shipping_division_name: row.shipping_division_name ?? null,
  };
}

/**
 * List orders containing at least one item owned by sellerId, exposing only seller-scoped counts/totals.
 */
async function listOrdersForSeller(
  sellerId,
  { order_status, limit = 20, offset = 0 } = {}
) {
  const where = [
    'EXISTS (SELECT 1 FROM order_items oi_filter WHERE oi_filter.order_id = o.id AND oi_filter.seller_id = ?)',
  ];
  const filterParams = [sellerId];

  if (order_status) {
    where.push('o.order_status = ?');
    filterParams.push(order_status);
  }

  const whereClause = `WHERE ${where.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM orders o
     ${whereClause}`,
    filterParams
  );

  const [rows] = await pool.query(
    `SELECT o.id,
            o.order_number,
            o.order_status,
            o.placed_at,
            o.updated_at,
            (SELECT COUNT(*)
             FROM order_items oi_s
             WHERE oi_s.order_id = o.id AND oi_s.seller_id = ?) AS seller_item_count,
            (SELECT COALESCE(SUM(oi_s.quantity), 0)
             FROM order_items oi_s
             WHERE oi_s.order_id = o.id AND oi_s.seller_id = ?) AS seller_total_quantity,
            (SELECT COALESCE(SUM(oi_s.line_total), 0)
             FROM order_items oi_s
             WHERE oi_s.order_id = o.id AND oi_s.seller_id = ?) AS seller_subtotal_amount,
            (SELECT COUNT(DISTINCT oi_all.seller_id)
             FROM order_items oi_all
             WHERE oi_all.order_id = o.id) AS distinct_seller_count,
            sa.recipient_name AS shipping_recipient_name,
            d.name AS shipping_district_name,
            dv.name AS shipping_division_name
     FROM orders o
     LEFT JOIN shipping_addresses sa ON sa.order_id = o.id
     LEFT JOIN districts d ON d.id = sa.district_id
     LEFT JOIN divisions dv ON dv.id = d.division_id
     ${whereClause}
     ORDER BY o.placed_at DESC, o.id DESC
     LIMIT ? OFFSET ?`,
    [sellerId, sellerId, sellerId, ...filterParams, Number(limit), Number(offset)]
  );

  return {
    orders: rows.map(formatSellerOrderSummary),
    total: Number(countRows[0]?.total || 0),
  };
}

/**
 * Retrieve a single order for a seller, exposing only that seller's items, seller subtotal,
 * and fulfillment shipping address. Returns null if the seller owns no items in this order.
 */
async function getOrderByIdForSeller(sellerId, orderId, executor = pool) {
  const [orderRows] = await executor.query(
    `SELECT id, order_number, order_status, placed_at, updated_at
     FROM orders
     WHERE id = ?
     LIMIT 1`,
    [orderId]
  );
  if (!orderRows.length) return null;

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
     WHERE oi.order_id = ? AND oi.seller_id = ?
     ORDER BY oi.id ASC`,
    [orderId, sellerId]
  );

  if (!itemRows.length) return null;

  const [sellerCountRows] = await executor.query(
    `SELECT COUNT(DISTINCT seller_id) AS seller_count
     FROM order_items
     WHERE order_id = ?`,
    [orderId]
  );

  const shippingAddress = await orderService.fetchShippingAddressForOrder(
    executor,
    orderId
  );

  const items = itemRows.map(orderService.formatOrderItem);
  const sellerSubtotal = Number(
    items.reduce((sum, item) => sum + item.line_total, 0).toFixed(2)
  );
  const sellerTotalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const order = orderRows[0];

  return {
    id: order.id,
    order_number: order.order_number,
    order_status: order.order_status,
    placed_at: order.placed_at,
    updated_at: order.updated_at,
    is_multi_seller: Number(sellerCountRows[0]?.seller_count || 0) > 1,
    seller_item_count: items.length,
    seller_total_quantity: sellerTotalQuantity,
    seller_subtotal_amount: sellerSubtotal,
    items,
    shipping_address: shippingAddress,
  };
}

/**
 * List all orders across sellers and buyers for admin inspection.
 */
async function listOrdersForAdmin({
  order_status,
  seller_id,
  q,
  limit = 20,
  offset = 0,
} = {}) {
  const where = [];
  const params = [];

  if (order_status) {
    where.push('o.order_status = ?');
    params.push(order_status);
  }
  if (seller_id) {
    where.push(
      'EXISTS (SELECT 1 FROM order_items oi_filter WHERE oi_filter.order_id = o.id AND oi_filter.seller_id = ?)'
    );
    params.push(seller_id);
  }
  if (q) {
    const pattern = `%${q}%`;
    where.push(
      '(o.order_number LIKE ? OR sa.recipient_name LIKE ? OR sa.phone LIKE ?)'
    );
    params.push(pattern, pattern, pattern);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM orders o
     LEFT JOIN shipping_addresses sa ON sa.order_id = o.id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT o.id,
            o.order_number,
            o.buyer_user_id,
            o.subtotal_amount,
            o.shipping_fee,
            o.total_amount,
            o.order_status,
            o.placed_at,
            o.updated_at,
            u.full_name AS buyer_name,
            u.email AS buyer_email,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
            (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS total_quantity,
            (SELECT COUNT(DISTINCT oi.seller_id) FROM order_items oi WHERE oi.order_id = o.id) AS seller_count,
            sa.recipient_name AS shipping_recipient_name,
            sa.phone AS shipping_phone,
            d.name AS shipping_district_name,
            dv.name AS shipping_division_name
     FROM orders o
     INNER JOIN users u ON u.id = o.buyer_user_id
     LEFT JOIN shipping_addresses sa ON sa.order_id = o.id
     LEFT JOIN districts d ON d.id = sa.district_id
     LEFT JOIN divisions dv ON dv.id = d.division_id
     ${whereClause}
     ORDER BY o.placed_at DESC, o.id DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    orders: rows.map(formatAdminOrderSummary),
    total: Number(countRows[0]?.total || 0),
  };
}

/**
 * Retrieve complete order record for admin inspection without exposing user passwords/credentials.
 */
async function getOrderByIdForAdmin(orderId, executor = pool) {
  const [orderRows] = await executor.query(
    `SELECT o.id,
            o.order_number,
            o.buyer_user_id,
            o.subtotal_amount,
            o.shipping_fee,
            o.total_amount,
            o.order_status,
            o.placed_at,
            o.updated_at,
            u.full_name AS buyer_full_name,
            u.email AS buyer_email,
            u.phone AS buyer_phone,
            u.account_status AS buyer_account_status
     FROM orders o
     INNER JOIN users u ON u.id = o.buyer_user_id
     WHERE o.id = ?
     LIMIT 1`,
    [orderId]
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

  const shippingAddress = await orderService.fetchShippingAddressForOrder(
    executor,
    orderId
  );

  const items = itemRows.map(orderService.formatOrderItem);
  const sellerCount = new Set(items.map((item) => Number(item.seller_id))).size;

  return {
    id: order.id,
    order_number: order.order_number,
    subtotal_amount: Number(order.subtotal_amount),
    shipping_fee: Number(order.shipping_fee),
    total_amount: Number(order.total_amount),
    order_status: order.order_status,
    placed_at: order.placed_at,
    updated_at: order.updated_at,
    seller_count: sellerCount,
    is_multi_seller: sellerCount > 1,
    item_count: items.length,
    total_quantity: items.reduce((sum, item) => sum + item.quantity, 0),
    buyer: {
      id: order.buyer_user_id,
      full_name: order.buyer_full_name,
      email: order.buyer_email,
      phone: order.buyer_phone ?? null,
      account_status: order.buyer_account_status,
    },
    items,
    shipping_address: shippingAddress,
  };
}

/**
 * Atomically transition an order's status with strict actor rules, single-seller enforcement,
 * row locking, and one-time stock restoration when transitioning into CANCELLED.
 */
async function transitionOrderStatus({
  orderId,
  actor,
  actorUserId,
  sellerId,
  nextStatus,
}) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [orderRows] = await connection.query(
      `SELECT id, order_number, buyer_user_id, order_status
       FROM orders
       WHERE id = ?
       FOR UPDATE`,
      [orderId]
    );

    if (!orderRows.length) {
      const err = new Error('Order not found');
      err.statusCode = 404;
      throw err;
    }

    const order = orderRows[0];

    if (
      actor === 'CUSTOMER' &&
      Number(order.buyer_user_id) !== Number(actorUserId)
    ) {
      const err = new Error('Order not found');
      err.statusCode = 404;
      throw err;
    }

    const [itemRows] = await connection.query(
      `SELECT id, product_id, seller_id, quantity
       FROM order_items
       WHERE order_id = ?
       ORDER BY product_id ASC
       FOR UPDATE`,
      [orderId]
    );

    if (actor === 'SELLER') {
      const sellerOwnsItems = itemRows.some(
        (row) => Number(row.seller_id) === Number(sellerId)
      );
      if (!sellerOwnsItems) {
        const err = new Error('Order not found');
        err.statusCode = 404;
        throw err;
      }

      const distinctSellers = new Set(
        itemRows.map((row) => Number(row.seller_id))
      );
      if (distinctSellers.size > 1) {
        const err = new Error(
          'Multi-seller orders cannot be updated by an individual seller'
        );
        err.statusCode = 409;
        throw err;
      }
    }

    if (nextStatus === 'REFUNDED') {
      const err = new Error(
        'Setting order status to REFUNDED is not supported in this phase'
      );
      err.statusCode = 409;
      throw err;
    }

    const currentStatus = String(order.order_status || '').toUpperCase();
    if (currentStatus === nextStatus) {
      const err = new Error(`Order is already in ${currentStatus} status`);
      err.statusCode = 409;
      throw err;
    }

    const transitionMap =
      actor === 'CUSTOMER'
        ? CUSTOMER_CANCEL_TRANSITIONS
        : FULFILLMENT_TRANSITIONS;

    const allowedNext = transitionMap[currentStatus] || [];
    if (!allowedNext.includes(nextStatus)) {
      const err = new Error(
        `Cannot transition order from ${currentStatus} to ${nextStatus}`
      );
      err.statusCode = 409;
      throw err;
    }

    const [updateResult] = await connection.query(
      `UPDATE orders
       SET order_status = ?,
           updated_at = NOW()
       WHERE id = ? AND order_status = ?`,
      [nextStatus, orderId, currentStatus]
    );

    if (!updateResult || updateResult.affectedRows !== 1) {
      const err = new Error('Order status changed concurrently; please retry');
      err.statusCode = 409;
      throw err;
    }

    if (nextStatus === 'CANCELLED') {
      const qtyByProductId = new Map();
      for (const item of itemRows) {
        const productId = Number(item.product_id);
        const qty = Number(item.quantity);
        if (qty > 0) {
          qtyByProductId.set(
            productId,
            (qtyByProductId.get(productId) || 0) + qty
          );
        }
      }

      const sortedProductIds = [...qtyByProductId.keys()].sort((a, b) => a - b);
      if (sortedProductIds.length > 0) {
        await connection.query(
          `SELECT id
           FROM products
           WHERE id IN (?)
           ORDER BY id ASC
           FOR UPDATE`,
          [sortedProductIds]
        );

        for (const productId of sortedProductIds) {
          await connection.query(
            `UPDATE products
             SET stock_quantity = stock_quantity + ?,
                 updated_at = NOW()
             WHERE id = ?`,
            [qtyByProductId.get(productId), productId]
          );
        }
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (actor === 'SELLER') {
    return getOrderByIdForSeller(sellerId, orderId);
  }
  if (actor === 'ADMIN') {
    return getOrderByIdForAdmin(orderId);
  }
  return orderService.getOrderByIdForBuyer(actorUserId, orderId);
}

async function updateOrderStatusBySeller(sellerId, orderId, nextStatus) {
  return transitionOrderStatus({
    orderId,
    actor: 'SELLER',
    sellerId,
    nextStatus,
  });
}

async function updateOrderStatusByAdmin(orderId, nextStatus) {
  return transitionOrderStatus({
    orderId,
    actor: 'ADMIN',
    nextStatus,
  });
}

async function cancelOrderByBuyer(buyerUserId, orderId) {
  return transitionOrderStatus({
    orderId,
    actor: 'CUSTOMER',
    actorUserId: buyerUserId,
    nextStatus: 'CANCELLED',
  });
}

module.exports = {
  FULFILLMENT_TRANSITIONS,
  CUSTOMER_CANCEL_TRANSITIONS,
  listOrdersForSeller,
  getOrderByIdForSeller,
  listOrdersForAdmin,
  getOrderByIdForAdmin,
  updateOrderStatusBySeller,
  updateOrderStatusByAdmin,
  cancelOrderByBuyer,
};
