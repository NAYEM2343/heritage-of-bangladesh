const productService = require('./product.service');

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

function parseNonNegativeNumber(val) {
  if (typeof val !== 'string' || val.trim() === '') return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

/**
 * GET /api/products/categories
 */
async function listCategories(req, res) {
  try {
    const categories = await productService.listCategories();
    return res.status(200).json({ success: true, data: categories });
  } catch (err) {
    console.error('Product categories error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/products
 */
async function list(req, res) {
  try {
    const {
      category_id,
      district_id,
      division_id,
      seller_id,
      in_stock,
      min_price,
      max_price,
      q,
      search,
      sort,
      limit,
      offset,
    } = req.query;

    let parsedCategoryId;
    if (category_id !== undefined && category_id !== '' && String(category_id).trim().toLowerCase() !== 'all') {
      parsedCategoryId = parsePositiveInt(category_id);
      if (parsedCategoryId === null) {
        return res.status(400).json({ success: false, message: 'Invalid category_id; must be a positive integer' });
      }
    }

    let parsedDistrictId;
    if (district_id !== undefined && district_id !== '') {
      parsedDistrictId = parsePositiveInt(district_id);
      if (parsedDistrictId === null) {
        return res.status(400).json({ success: false, message: 'Invalid district_id; must be a positive integer' });
      }
    }

    let parsedDivisionId;
    if (division_id !== undefined && division_id !== '') {
      parsedDivisionId = parsePositiveInt(division_id);
      if (parsedDivisionId === null) {
        return res.status(400).json({ success: false, message: 'Invalid division_id; must be a positive integer' });
      }
    }

    let parsedSellerId;
    if (seller_id !== undefined && seller_id !== '') {
      parsedSellerId = parsePositiveInt(seller_id);
      if (parsedSellerId === null) {
        return res.status(400).json({ success: false, message: 'Invalid seller_id; must be a positive integer' });
      }
    }

    let parsedInStock = false;
    if (in_stock !== undefined && in_stock !== '') {
      if (in_stock === 'true' || in_stock === '1') {
        parsedInStock = true;
      } else if (in_stock === 'false' || in_stock === '0') {
        parsedInStock = false;
      } else {
        return res.status(400).json({ success: false, message: 'Invalid in_stock filter; must be true/false or 1/0' });
      }
    }

    let parsedMinPrice;
    if (min_price !== undefined && min_price !== '') {
      parsedMinPrice = parseNonNegativeNumber(min_price);
      if (parsedMinPrice === null) {
        return res.status(400).json({ success: false, message: 'Invalid min_price; must be a non-negative number' });
      }
    }

    let parsedMaxPrice;
    if (max_price !== undefined && max_price !== '') {
      parsedMaxPrice = parseNonNegativeNumber(max_price);
      if (parsedMaxPrice === null) {
        return res.status(400).json({ success: false, message: 'Invalid max_price; must be a non-negative number' });
      }
    }

    if (parsedMinPrice !== undefined && parsedMaxPrice !== undefined && parsedMinPrice > parsedMaxPrice) {
      return res.status(400).json({ success: false, message: 'min_price cannot exceed max_price' });
    }

    const rawKeyword = q !== undefined ? q : search;
    let keyword;
    if (rawKeyword !== undefined) {
      if (typeof rawKeyword !== 'string') {
        return res.status(400).json({ success: false, message: 'Invalid search query; must be a string' });
      }
      const trimmed = rawKeyword.trim();
      if (trimmed.length > 100) {
        return res.status(400).json({ success: false, message: 'Search query must not exceed 100 characters' });
      }
      if (trimmed.length > 0) {
        keyword = trimmed;
      }
    }

    let sortKey = 'newest';
    if (sort !== undefined && sort !== '') {
      if (typeof sort !== 'string' || !Object.prototype.hasOwnProperty.call(productService.SORT_OPTIONS, sort)) {
        return res.status(400).json({
          success: false,
          message: `Invalid sort option; allowed: ${Object.keys(productService.SORT_OPTIONS).join(', ')}`,
        });
      }
      sortKey = sort;
    }

    let lim = 20;
    if (limit !== undefined && limit !== '') {
      lim = parsePositiveInt(limit);
      if (lim === null || lim > 100) {
        return res.status(400).json({ success: false, message: 'Invalid limit; must be an integer between 1 and 100' });
      }
    }

    let off = 0;
    if (offset !== undefined && offset !== '') {
      off = parseNonNegativeInt(offset);
      if (off === null) {
        return res.status(400).json({ success: false, message: 'Invalid offset; must be a non-negative integer' });
      }
    }

    const { products, total } = await productService.listPublishedProducts({
      category_id: parsedCategoryId,
      district_id: parsedDistrictId,
      division_id: parsedDivisionId,
      seller_id: parsedSellerId,
      in_stock: parsedInStock,
      min_price: parsedMinPrice,
      max_price: parsedMaxPrice,
      q: keyword,
      sort: sortKey,
      limit: lim,
      offset: off,
    });

    return res.status(200).json({
      success: true,
      data: products,
      pagination: { total, limit: lim, offset: off },
    });
  } catch (err) {
    console.error('List products error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

function parseProductSlug(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim().toLowerCase();
  if (!trimmed || trimmed.length > 180 || !/^[a-z0-9-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * GET /api/products/slug/:slug
 */
async function getBySlug(req, res) {
  try {
    const slug = parseProductSlug(req.params.slug);
    if (!slug) {
      return res.status(400).json({ success: false, message: 'Invalid product slug parameter' });
    }
    const product = await productService.getPublishedProductBySlug(slug);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.status(200).json({ success: true, data: product });
  } catch (err) {
    console.error('Get product by slug error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/products/:id
 */
async function getById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid product id parameter' });
    }
    const product = await productService.getPublishedProductById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.status(200).json({ success: true, data: product });
  } catch (err) {
    console.error('Get product error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  listCategories,
  list,
  getBySlug,
  getById,
};
