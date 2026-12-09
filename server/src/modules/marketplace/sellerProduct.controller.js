const sellerProductService = require('./sellerProduct.service');

const PRIVILEGED_PRODUCT_FIELDS = [
  'seller_id',
  'is_published',
  'is_approved',
  'is_active',
  'user_id',
  'id',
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

function parsePositivePrice(val) {
  if (typeof val !== 'string' && typeof val !== 'number') return null;
  const str = String(val).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0 || num > 99999999.99) return null;
  return Number(num.toFixed(2));
}

function validateProductPayload(rawBody) {
  const body =
    rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
      ? rawBody
      : {};

  for (const forbidden of PRIVILEGED_PRODUCT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, forbidden)) {
      return {
        error: `Field '${forbidden}' cannot be set via this endpoint`,
      };
    }
  }

  const { title, slug, description, price, stock_quantity, category_id, district_id } =
    body;

  if (typeof title !== 'string' || !title.trim()) {
    return { error: 'Product title is required' };
  }
  const cleanTitle = title.trim();
  if (cleanTitle.length < 3 || cleanTitle.length > 180) {
    return { error: 'Product title must be between 3 and 180 characters' };
  }

  let cleanSlug = null;
  if (slug !== undefined && slug !== null && String(slug).trim() !== '') {
    if (typeof slug !== 'string') {
      return { error: 'Slug must be a string' };
    }
    const normalizedSlug = slug.trim().toLowerCase();
    if (normalizedSlug.length > 180 || !/^[a-z0-9-]+$/.test(normalizedSlug)) {
      return {
        error: 'Slug may contain only lowercase letters, numbers, and hyphens',
      };
    }
    cleanSlug = normalizedSlug;
  }

  if (typeof description !== 'string' || !description.trim()) {
    return { error: 'Product description is required' };
  }
  const cleanDescription = description.trim();
  if (cleanDescription.length < 10 || cleanDescription.length > 5000) {
    return {
      error: 'Product description must be between 10 and 5000 characters',
    };
  }

  const parsedPrice = parsePositivePrice(price);
  if (parsedPrice === null) {
    return {
      error: 'Price must be a valid positive amount with up to 2 decimal places',
    };
  }

  const parsedStock = parseNonNegativeInt(stock_quantity);
  if (parsedStock === null || parsedStock > 1000000) {
    return {
      error: 'Stock quantity must be a non-negative integer (0 to 1,000,000)',
    };
  }

  const parsedCategoryId = parsePositiveInt(category_id);
  if (parsedCategoryId === null) {
    return { error: 'Valid category_id is required' };
  }

  const parsedDistrictId = parsePositiveInt(district_id);
  if (parsedDistrictId === null) {
    return { error: 'Valid district_id is required' };
  }

  return {
    data: {
      title: cleanTitle,
      slug: cleanSlug,
      description: cleanDescription,
      price: parsedPrice,
      stock_quantity: parsedStock,
      category_id: parsedCategoryId,
      district_id: parsedDistrictId,
    },
  };
}

/**
 * Middleware verifying the authenticated user has an approved, active seller record.
 */
async function requireApprovedSeller(req, res, next) {
  try {
    const seller = await sellerProductService.getApprovedSellerByUserId(
      req.user.id
    );
    if (!seller) {
      return res.status(403).json({
        success: false,
        message: 'Seller profile not found for your account',
      });
    }
    if (!seller.is_approved) {
      return res.status(403).json({
        success: false,
        message: 'Your seller profile has not been approved yet',
      });
    }
    if (!seller.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Your seller profile is currently inactive',
      });
    }
    req.seller = seller;
    return next();
  } catch (err) {
    console.error('Require approved seller error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * Pre-upload middleware checking :id validity and ownership BEFORE Multer writes to disk.
 */
async function verifyOwnedProductParam(req, res, next) {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product id parameter' });
    }
    const owned = await sellerProductService.checkProductOwnership(
      req.seller.id,
      productId
    );
    if (!owned) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    req.ownedProductId = productId;
    return next();
  } catch (err) {
    console.error('Verify owned product error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/sellers/me/products
 */
async function listMyProducts(req, res) {
  try {
    const dashboard = await sellerProductService.listSellerProducts(
      req.seller.id
    );
    return res.status(200).json({
      success: true,
      data: {
        seller: req.seller,
        counts: dashboard.counts,
        products: dashboard.products,
      },
    });
  } catch (err) {
    console.error('List seller products error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/sellers/me/products/:id
 */
async function getMyProductById(req, res) {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product id parameter' });
    }
    const product = await sellerProductService.getOwnedProductById(
      req.seller.id,
      productId
    );
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: 'Product not found' });
    }
    return res.status(200).json({ success: true, data: product });
  } catch (err) {
    console.error('Get seller product error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * POST /api/sellers/me/products
 */
async function createProduct(req, res) {
  try {
    const { error, data } = validateProductPayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const created = await sellerProductService.createSellerProduct(
      req.seller.id,
      data
    );
    return res.status(201).json({
      success: true,
      message: 'Product created as unpublished draft',
      data: created,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Create seller product error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PUT /api/sellers/me/products/:id
 */
async function updateProduct(req, res) {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product id parameter' });
    }

    const { error, data } = validateProductPayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const updated = await sellerProductService.updateSellerProduct(
      req.seller.id,
      productId,
      data
    );
    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Update seller product error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/sellers/me/products/:id/publish
 */
async function publishProduct(req, res) {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product id parameter' });
    }
    const updated = await sellerProductService.setSellerProductPublication(
      req.seller.id,
      productId,
      true
    );
    return res.status(200).json({
      success: true,
      message: 'Product published to public marketplace',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Publish seller product error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/sellers/me/products/:id/unpublish
 */
async function unpublishProduct(req, res) {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product id parameter' });
    }
    const updated = await sellerProductService.setSellerProductPublication(
      req.seller.id,
      productId,
      false
    );
    return res.status(200).json({
      success: true,
      message: 'Product unpublished from public marketplace',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Unpublish seller product error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * POST /api/sellers/me/products/:id/images
 */
async function uploadImages(req, res) {
  try {
    const files = Array.isArray(req.files) ? req.files : [];
    if (!files.length) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one image to upload',
      });
    }

    const updated = await sellerProductService.addProductImages(
      req.seller.id,
      req.ownedProductId,
      files
    );
    return res.status(200).json({
      success: true,
      message: `${files.length} image(s) uploaded`,
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Upload product images error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/sellers/me/products/:id/images/:imageId/primary
 */
async function setPrimaryImage(req, res) {
  try {
    const productId = parsePositiveInt(req.params.id);
    const imageId = parsePositiveInt(req.params.imageId);
    if (!productId || !imageId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product or image id parameter',
      });
    }

    const updated = await sellerProductService.setPrimaryProductImage(
      req.seller.id,
      productId,
      imageId
    );
    return res.status(200).json({
      success: true,
      message: 'Primary product image updated',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Set primary product image error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * DELETE /api/sellers/me/products/:id/images/:imageId
 */
async function deleteImage(req, res) {
  try {
    const productId = parsePositiveInt(req.params.id);
    const imageId = parsePositiveInt(req.params.imageId);
    if (!productId || !imageId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product or image id parameter',
      });
    }

    const updated = await sellerProductService.deleteProductImage(
      req.seller.id,
      productId,
      imageId
    );
    return res.status(200).json({
      success: true,
      message: 'Product image deleted',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Delete product image error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  requireApprovedSeller,
  verifyOwnedProductParam,
  listMyProducts,
  getMyProductById,
  createProduct,
  updateProduct,
  publishProduct,
  unpublishProduct,
  uploadImages,
  setPrimaryImage,
  deleteImage,
};
