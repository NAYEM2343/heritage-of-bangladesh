const orderService = require('./order.service');
const orderManagementService = require('./orderManagement.service');

const PHONE_REGEX = /^[+0-9() -]{7,25}$/;

const FORBIDDEN_ORDER_FIELDS = [
  'id',
  'order_number',
  'buyer_user_id',
  'user_id',
  'product_id',
  'seller_id',
  'price',
  'unit_price',
  'unit_price_snapshot',
  'line_total',
  'subtotal_amount',
  'shipping_fee',
  'total_amount',
  'order_status',
  'status',
  'items',
  'order_items',
  'order_id',
];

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

function validatePlaceOrderBody(rawBody) {
  const body =
    rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
      ? rawBody
      : {};

  for (const field of FORBIDDEN_ORDER_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      return {
        error: `Field '${field}' cannot be supplied by client`,
      };
    }
  }

  let shippingSource = body;
  if (Object.prototype.hasOwnProperty.call(body, 'shipping_address')) {
    if (
      !body.shipping_address ||
      typeof body.shipping_address !== 'object' ||
      Array.isArray(body.shipping_address)
    ) {
      return { error: 'shipping_address must be an object' };
    }
    for (const field of FORBIDDEN_ORDER_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body.shipping_address, field)) {
        return {
          error: `Field '${field}' cannot be supplied by client`,
        };
      }
    }
    shippingSource = body.shipping_address;
  }

  const { recipient_name, phone, district_id, address_line, postal_code } =
    shippingSource;

  if (typeof recipient_name !== 'string' || !recipient_name.trim()) {
    return { error: 'recipient_name is required' };
  }
  const cleanRecipientName = recipient_name.trim();
  if (cleanRecipientName.length < 2 || cleanRecipientName.length > 120) {
    return {
      error: 'recipient_name must be between 2 and 120 characters',
    };
  }

  if (typeof phone !== 'string' || !phone.trim()) {
    return { error: 'phone is required' };
  }
  const cleanPhone = phone.trim();
  if (!PHONE_REGEX.test(cleanPhone)) {
    return {
      error: 'phone must be 7 to 25 characters containing digits or +()- spaces',
    };
  }

  const parsedDistrictId = parsePositiveInt(district_id);
  if (!parsedDistrictId) {
    return { error: 'Valid positive integer district_id is required' };
  }

  if (typeof address_line !== 'string' || !address_line.trim()) {
    return { error: 'address_line is required' };
  }
  const cleanAddressLine = address_line.trim();
  if (cleanAddressLine.length < 5 || cleanAddressLine.length > 255) {
    return {
      error: 'address_line must be between 5 and 255 characters',
    };
  }

  let cleanPostalCode = null;
  if (postal_code !== undefined && postal_code !== null && String(postal_code).trim() !== '') {
    if (typeof postal_code !== 'string') {
      return { error: 'postal_code must be a string' };
    }
    const trimmedPostal = postal_code.trim();
    if (trimmedPostal.length < 2 || trimmedPostal.length > 20) {
      return {
        error: 'postal_code must be between 2 and 20 characters',
      };
    }
    cleanPostalCode = trimmedPostal;
  }

  return {
    shippingDetails: {
      recipient_name: cleanRecipientName,
      phone: cleanPhone,
      district_id: parsedDistrictId,
      address_line: cleanAddressLine,
      postal_code: cleanPostalCode,
    },
  };
}

/**
 * POST /api/orders
 */
async function createOrder(req, res) {
  try {
    const { error, shippingDetails } = validatePlaceOrderBody(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const order = await orderService.placeOrder(req.user.id, shippingDetails);
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: order,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Create order error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/orders
 */
async function listOrders(req, res) {
  try {
    const { order_status, status, limit, offset } = req.query;

    const rawStatus = order_status !== undefined ? order_status : status;
    let normalizedStatus;
    if (rawStatus !== undefined && rawStatus !== '') {
      normalizedStatus = orderService.normalizeOrderStatus(rawStatus);
      if (!normalizedStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid order_status; allowed: ${orderService.VALID_ORDER_STATUSES.join(', ')}`,
        });
      }
    }

    let lim = 20;
    if (limit !== undefined && limit !== '') {
      lim = parsePositiveInt(limit);
      if (lim === null || lim > 100) {
        return res.status(400).json({
          success: false,
          message: 'Invalid limit; must be an integer between 1 and 100',
        });
      }
    }

    let off = 0;
    if (offset !== undefined && offset !== '') {
      off = parseNonNegativeInt(offset);
      if (off === null) {
        return res.status(400).json({
          success: false,
          message: 'Invalid offset; must be a non-negative integer',
        });
      }
    }

    const { orders, total } = await orderService.listOrdersForBuyer(req.user.id, {
      order_status: normalizedStatus,
      limit: lim,
      offset: off,
    });

    return res.status(200).json({
      success: true,
      data: orders,
      pagination: { total, limit: lim, offset: off },
    });
  } catch (err) {
    console.error('List orders error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/orders/:id
 */
async function getOrderById(req, res) {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid order id parameter' });
    }

    const order = await orderService.getOrderByIdForBuyer(req.user.id, orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (err) {
    console.error('Get order error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/orders/:id/cancel
 */
async function cancelOrder(req, res) {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid order id parameter' });
    }

    const updated = await orderManagementService.cancelOrderByBuyer(
      req.user.id,
      orderId
    );

    return res.status(200).json({
      success: true,
      message: 'Order cancelled',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Cancel order error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  createOrder,
  listOrders,
  getOrderById,
  cancelOrder,
};
