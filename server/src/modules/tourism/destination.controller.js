const destinationService = require('./destination.service');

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

/**
 * GET /api/destinations/categories
 */
async function listCategories(req, res) {
  try {
    const categories = await destinationService.listCategories();
    return res.status(200).json({ success: true, data: categories });
  } catch (err) {
    console.error('Destination categories error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/destinations
 */
async function list(req, res) {
  try {
    const { district_id, category_id, division_id, status, q, search, sort, limit, offset } = req.query;

    // Public API only permits PUBLISHED status if status param is supplied
    if (status !== undefined && status !== '') {
      if (typeof status !== 'string' || status.trim().toUpperCase() !== 'PUBLISHED') {
        return res.status(400).json({
          success: false,
          message: 'Only PUBLISHED destinations are accessible publicly',
        });
      }
    }

    let parsedDistrictId;
    if (district_id !== undefined && district_id !== '') {
      parsedDistrictId = parsePositiveInt(district_id);
      if (parsedDistrictId === null) {
        return res.status(400).json({ success: false, message: 'Invalid district_id; must be a positive integer' });
      }
    }

    let parsedCategoryId;
    if (category_id !== undefined && category_id !== '') {
      parsedCategoryId = parsePositiveInt(category_id);
      if (parsedCategoryId === null) {
        return res.status(400).json({ success: false, message: 'Invalid category_id; must be a positive integer' });
      }
    }

    let parsedDivisionId;
    if (division_id !== undefined && division_id !== '') {
      parsedDivisionId = parsePositiveInt(division_id);
      if (parsedDivisionId === null) {
        return res.status(400).json({ success: false, message: 'Invalid division_id; must be a positive integer' });
      }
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
      if (typeof sort !== 'string' || !Object.prototype.hasOwnProperty.call(destinationService.SORT_OPTIONS, sort)) {
        return res.status(400).json({
          success: false,
          message: `Invalid sort option; allowed: ${Object.keys(destinationService.SORT_OPTIONS).join(', ')}`,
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

    const { destinations, total } = await destinationService.listPublishedDestinations({
      district_id: parsedDistrictId,
      category_id: parsedCategoryId,
      division_id: parsedDivisionId,
      q: keyword,
      sort: sortKey,
      limit: lim,
      offset: off,
    });

    return res.status(200).json({
      success: true,
      data: destinations,
      pagination: { total, limit: lim, offset: off },
    });
  } catch (err) {
    console.error('List destinations error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

function parseDestinationSlug(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim().toLowerCase();
  if (!trimmed || trimmed.length > 180 || !/^[a-z0-9-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * GET /api/destinations/slug/:slug
 */
async function getBySlug(req, res) {
  try {
    const slug = parseDestinationSlug(req.params.slug);
    if (!slug) {
      return res.status(400).json({ success: false, message: 'Invalid destination slug parameter' });
    }
    const destination = await destinationService.getPublishedDestinationBySlug(slug);
    if (!destination) {
      return res.status(404).json({ success: false, message: 'Destination not found' });
    }
    return res.status(200).json({ success: true, data: destination });
  } catch (err) {
    console.error('Get destination by slug error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/destinations/:id
 */
async function getById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid destination id parameter' });
    }
    const destination = await destinationService.getPublishedDestinationById(id);
    if (!destination) {
      return res.status(404).json({ success: false, message: 'Destination not found' });
    }
    return res.status(200).json({ success: true, data: destination });
  } catch (err) {
    console.error('Get destination error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  listCategories,
  list,
  getBySlug,
  getById,
};
