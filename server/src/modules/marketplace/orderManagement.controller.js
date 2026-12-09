const orderService = require('./order.service');
const orderManagementService = require('./orderManagement.service');

function parsePositiveInt(val) {
  if (typeof val !== 'string' && typeof val !== 'number') return null;
  const str = String(val).trim();
  if (!/^[1-9]\d*$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) ? num : null;
}

function parseNonNegativeInt(val) {
  if (typeof val !== 'string' && typeof val !== 'number') return null;
  const str = String(val).trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) ? num : null;
}

function parseListPaginationAndStatus(query) {
  const { order_status, status, limit, offset } = query;
  const rawStatus = order_status !== undefined ? order_status : status;

  let normalizedStatus;
  if (
    rawStatus !== undefined &&
    rawStatus !== '' &&
    String(rawStatus).trim().toUpperCase() !== 'ALL'
  ) {
    normalizedStatus = orderService.normalizeOrderStatus(rawStatus);
    if (!normalizedStatus) {
      return {
        error: `Invalid order_status; allowed: ${orderService.VALID_ORDER_STATUSES.join(', ')}`,
      };
    }
  }

  let lim = 20;
  if (limit !== undefined && limit !== '') {
    lim = parsePositiveInt(limit);
    if (lim === null || lim > 100) {
      return {
        error: 'Invalid limit; must be an integer between 1 and 100',
      };
    }
  }

  let off = 0;
  if (offset !== undefined && offset !== '') {
    off = parseNonNegativeInt(offset);
    if (off === null) {
      return {
        error: 'Invalid offset; must be a non-negative integer',
      };
    }
  }

  return {
    order_status: normalizedStatus,
    limit: lim,
    offset: off,
  };
}

function parseStatusUpdateBody(rawBody) {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { error: 'Request body must be a JSON object containing status' };
  }

  const keys = Object.keys(rawBody);
  if (keys.some((key) => key !== 'status')) {
    return { error: "Only 'status' may be provided in request body" };
  }

  if (typeof rawBody.status !== 'string' || !rawBody.status.trim()) {
    return { error: 'status is required' };
  }

  const normalizedStatus = orderService.normalizeOrderStatus(rawBody.status);
  if (!normalizedStatus) {
    return {
      error: `Invalid status; allowed: ${orderService.VALID_ORDER_STATUSES.join(', ')}`,
    };
  }

  return { status: normalizedStatus };
}

/**
 * GET /api/sellers/me/orders
 */
async function listSellerOrders(req, res) {
  try {
    const parsed = parseListPaginationAndStatus(req.query);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const { orders, total } = await orderManagementService.listOrdersForSeller(
      req.seller.id,
      parsed
    );

    return res.status(200).json({
      success: true,
      data: orders,
      pagination: { total, limit: parsed.limit, offset: parsed.offset },
    });
  } catch (err) {
    console.error('List seller orders error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/sellers/me/orders/:id
 */
async function getSellerOrderById(req, res) {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid order id parameter' });
    }

    const order = await orderManagementService.getOrderByIdForSeller(
      req.seller.id,
      orderId
    );
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: 'Order not found' });
    }

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (err) {
    console.error('Get seller order error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/sellers/me/orders/:id/status
 */
async function updateSellerOrderStatus(req, res) {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid order id parameter' });
    }

    const { error, status } = parseStatusUpdateBody(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const updated = await orderManagementService.updateOrderStatusBySeller(
      req.seller.id,
      orderId,
      status
    );

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${updated.order_status}`,
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Update seller order status error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/admin/orders
 */
async function listAdminOrders(req, res) {
  try {
    const parsed = parseListPaginationAndStatus(req.query);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const { seller_id, q, search } = req.query;
    let parsedSellerId;
    if (seller_id !== undefined && seller_id !== '') {
      parsedSellerId = parsePositiveInt(seller_id);
      if (parsedSellerId === null) {
        return res.status(400).json({
          success: false,
          message: 'Invalid seller_id; must be a positive integer',
        });
      }
    }

    const rawKeyword = q !== undefined ? q : search;
    let keyword;
    if (rawKeyword !== undefined) {
      if (typeof rawKeyword !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Invalid search query; must be a string',
        });
      }
      const trimmed = rawKeyword.trim();
      if (trimmed.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Search query must not exceed 100 characters',
        });
      }
      if (trimmed.length > 0) {
        keyword = trimmed;
      }
    }

    const { orders, total } = await orderManagementService.listOrdersForAdmin({
      ...parsed,
      seller_id: parsedSellerId,
      q: keyword,
    });

    return res.status(200).json({
      success: true,
      data: orders,
      pagination: { total, limit: parsed.limit, offset: parsed.offset },
    });
  } catch (err) {
    console.error('Admin list orders error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/admin/orders/:id
 */
async function getAdminOrderById(req, res) {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid order id parameter' });
    }

    const order = await orderManagementService.getOrderByIdForAdmin(orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: 'Order not found' });
    }

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (err) {
    console.error('Admin get order error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/admin/orders/:id/status
 */
async function updateAdminOrderStatus(req, res) {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid order id parameter' });
    }

    const { error, status } = parseStatusUpdateBody(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const updated = await orderManagementService.updateOrderStatusByAdmin(
      orderId,
      status
    );

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${updated.order_status}`,
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Admin update order status error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  listSellerOrders,
  getSellerOrderById,
  updateSellerOrderStatus,
  listAdminOrders,
  getAdminOrderById,
  updateAdminOrderStatus,
};
