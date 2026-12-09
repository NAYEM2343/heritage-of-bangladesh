const cartService = require('./cart.service');

const FORBIDDEN_CLIENT_FIELDS = [
  'user_id',
  'buyer_user_id',
  'cart_id',
  'seller_id',
  'price',
  'unit_price',
  'line_total',
  'subtotal_amount',
];

function parsePositiveInt(val) {
  if (typeof val !== 'string' && typeof val !== 'number') return null;
  const str = String(val).trim();
  if (!/^[1-9]\d*$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) ? num : null;
}

function getValidatedBody(rawBody) {
  const body =
    rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
      ? rawBody
      : {};

  for (const field of FORBIDDEN_CLIENT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      return {
        error: `Field '${field}' cannot be supplied by client`,
      };
    }
  }
  return { body };
}

/**
 * GET /api/cart
 */
async function getCart(req, res) {
  try {
    const cart = await cartService.getCart(req.user.id);
    return res.status(200).json({
      success: true,
      data: cart,
    });
  } catch (err) {
    console.error('Get cart error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * POST /api/cart/items
 */
async function addItem(req, res) {
  try {
    const { error, body } = getValidatedBody(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const productId = parsePositiveInt(body.product_id);
    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'Valid positive integer product_id is required',
      });
    }

    const quantity =
      body.quantity === undefined ? 1 : parsePositiveInt(body.quantity);
    if (!quantity || quantity > 1000) {
      return res.status(400).json({
        success: false,
        message: 'quantity must be a positive integer between 1 and 1000',
      });
    }

    const cart = await cartService.addItem(req.user.id, {
      product_id: productId,
      quantity,
    });

    return res.status(200).json({
      success: true,
      message: 'Item added to cart',
      data: cart,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Add cart item error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/cart/items/:itemId
 */
async function updateItem(req, res) {
  try {
    const itemId = parsePositiveInt(req.params.itemId);
    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid cart item id parameter',
      });
    }

    const { error, body } = getValidatedBody(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const quantity = parsePositiveInt(body.quantity);
    if (!quantity || quantity > 1000) {
      return res.status(400).json({
        success: false,
        message: 'quantity must be a positive integer between 1 and 1000',
      });
    }

    const cart = await cartService.updateItemQuantity(
      req.user.id,
      itemId,
      quantity
    );

    return res.status(200).json({
      success: true,
      message: 'Cart item quantity updated',
      data: cart,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Update cart item error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * DELETE /api/cart/items/:itemId
 */
async function removeItem(req, res) {
  try {
    const itemId = parsePositiveInt(req.params.itemId);
    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid cart item id parameter',
      });
    }

    const cart = await cartService.removeItem(req.user.id, itemId);
    return res.status(200).json({
      success: true,
      message: 'Item removed from cart',
      data: cart,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Remove cart item error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * DELETE /api/cart
 */
async function clearCart(req, res) {
  try {
    const cart = await cartService.clearCart(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Cart cleared',
      data: cart,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Clear cart error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
};
