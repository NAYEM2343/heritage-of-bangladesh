// src/modules/heritage/heritage.controller.js
// Express async controllers for the Heritage module.
// They delegate to the service layer defined in heritage.service.js and translate
// service results / errors into appropriate HTTP responses.

const heritageService = require('./heritage.service');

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

function parseListQuery(query) {
  const { district_id, category_id, category, division_id, q, search, sort, limit, offset } = query;

  let lim = 20;
  if (limit !== undefined && limit !== '') {
    lim = parsePositiveInt(limit);
    if (lim === null || lim > 100) {
      return { error: 'Invalid limit; must be an integer between 1 and 100' };
    }
  }

  let off = 0;
  if (offset !== undefined && offset !== '') {
    off = parseNonNegativeInt(offset);
    if (off === null) {
      return { error: 'Invalid offset; must be a non-negative integer' };
    }
  }

  let parsedDistrictId;
  if (district_id !== undefined && district_id !== '') {
    parsedDistrictId = parsePositiveInt(district_id);
    if (parsedDistrictId === null) {
      return { error: 'Invalid district_id; must be a positive integer' };
    }
  }

  let parsedCategoryId;
  if (category_id !== undefined && category_id !== '') {
    parsedCategoryId = parsePositiveInt(category_id);
    if (parsedCategoryId === null) {
      return { error: 'Invalid category_id; must be a positive integer' };
    }
  }

  let parsedCategorySlug;
  if (category !== undefined && category !== '') {
    if (typeof category !== 'string') {
      return { error: 'Invalid category; must be a category slug string' };
    }
    const normalizedSlug = category.trim().toLowerCase();
    if (normalizedSlug.length > 80 || !/^[a-z0-9-]+$/.test(normalizedSlug)) {
      return { error: 'Invalid category; must be a valid category slug' };
    }
    parsedCategorySlug = normalizedSlug;
  }

  let parsedDivisionId;
  if (division_id !== undefined && division_id !== '') {
    parsedDivisionId = parsePositiveInt(division_id);
    if (parsedDivisionId === null) {
      return { error: 'Invalid division_id; must be a positive integer' };
    }
  }

  const rawKeyword = q !== undefined ? q : search;
  let keyword;
  if (rawKeyword !== undefined) {
    if (typeof rawKeyword !== 'string') {
      return { error: 'Invalid search query; must be a string' };
    }
    const trimmed = rawKeyword.trim();
    if (trimmed.length > 100) {
      return { error: 'Search query must not exceed 100 characters' };
    }
    if (trimmed.length > 0) {
      keyword = trimmed;
    }
  }

  let sortKey = 'newest';
  if (sort !== undefined && sort !== '') {
    if (typeof sort !== 'string' || !Object.prototype.hasOwnProperty.call(heritageService.SORT_OPTIONS, sort)) {
      return { error: `Invalid sort option; allowed: ${Object.keys(heritageService.SORT_OPTIONS).join(', ')}` };
    }
    sortKey = sort;
  }

  return {
    params: {
      district_id: parsedDistrictId,
      category_id: parsedCategoryId,
      category: parsedCategorySlug,
      division_id: parsedDivisionId,
      q: keyword,
      sort: sortKey,
      limit: lim,
      offset: off,
    },
  };
}

/**
 * GET /api/heritage
 * Public endpoint – list published heritage records with pagination,
 * sorting, keyword search, and filtering by district_id, category_id, division_id.
 */
async function list(req, res) {
  try {
    const parsed = parseListQuery(req.query);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const { records, total } = await heritageService.listPublished(parsed.params);
    return res.status(200).json({
      success: true,
      data: records,
      pagination: {
        total,
        limit: parsed.params.limit,
        offset: parsed.params.offset,
      },
    });
  } catch (err) {
    console.error('Heritage list error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/heritage/categories
 * Public endpoint – list all heritage categories with published record counts.
 */
async function listCategories(req, res) {
  try {
    const categories = await heritageService.listCategories();
    return res.status(200).json({ success: true, data: categories });
  } catch (err) {
    console.error('Heritage categories error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/heritage/admin/records
 * ADMIN-only – list heritage records across all statuses (Draft, Published, Archived).
 */
async function listAdmin(req, res) {
  try {
    const parsed = parseListQuery(req.query);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const { status } = req.query;
    let normalizedStatus;
    if (status !== undefined && status !== '') {
      if (typeof status !== 'string') {
        return res.status(400).json({ success: false, message: 'Invalid status filter' });
      }
      const match = heritageService.VALID_ADMIN_STATUSES.find(
        (s) => s.toLowerCase() === status.trim().toLowerCase()
      );
      if (!match) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter; allowed: ${heritageService.VALID_ADMIN_STATUSES.join(', ')}`,
        });
      }
      normalizedStatus = match;
    }

    const { records, total } = await heritageService.listAdminRecords({
      ...parsed.params,
      status: normalizedStatus,
    });
    return res.status(200).json({
      success: true,
      data: records,
      pagination: {
        total,
        limit: parsed.params.limit,
        offset: parsed.params.offset,
      },
    });
  } catch (err) {
    console.error('Heritage admin list error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/heritage/admin/records/:id
 * ADMIN-only – fetch a single heritage record regardless of status.
 */
async function getAdminById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid id parameter' });
    }
    const record = await heritageService.getAnyById(id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }
    return res.status(200).json({ success: true, data: record });
  } catch (err) {
    console.error('Heritage admin getById error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/heritage/:id
 * Public endpoint – fetch a single published record (including its images).
 */
async function getById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid id parameter' });
    }
    const record = await heritageService.getPublishedById(id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }
    return res.status(200).json({ success: true, data: record });
  } catch (err) {
    console.error('Heritage getById error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

function validateImagesPayload(images) {
  if (images === undefined) return { value: undefined };
  if (!Array.isArray(images)) {
    return { error: 'Images must be an array' };
  }
  if (images.length > 20) {
    return { error: 'Maximum of 20 images allowed' };
  }
  const cleanImages = [];
  for (const img of images) {
    if (typeof img !== 'object' || img === null || Array.isArray(img)) {
      return { error: 'Each image must be an object' };
    }
    if (!img.image_url || typeof img.image_url !== 'string' || img.image_url.trim() === '') {
      return { error: 'Each image must have a non-empty image_url string' };
    }
    const cleanUrl = img.image_url.trim();
    if (cleanUrl.length > 255) {
      return { error: 'image_url must not exceed 255 characters' };
    }
    let cleanCaption = null;
    if (img.caption !== undefined && img.caption !== null) {
      if (typeof img.caption !== 'string') {
        return { error: 'Image caption must be a string' };
      }
      cleanCaption = img.caption.trim();
      if (cleanCaption.length > 255) {
        return { error: 'Image caption must not exceed 255 characters' };
      }
      if (cleanCaption === '') cleanCaption = null;
    }
    if (img.is_primary !== undefined && typeof img.is_primary !== 'boolean' && img.is_primary !== 0 && img.is_primary !== 1) {
      return { error: 'is_primary must be boolean or 0/1' };
    }
    cleanImages.push({
      image_url: cleanUrl,
      caption: cleanCaption,
      is_primary: img.is_primary ? 1 : 0,
    });
  }
  return { value: cleanImages };
}

/**
 * POST /api/heritage
 * ADMIN‑only – create a new heritage record.
 * Expected body: { data: { ...record fields... }, images: [{ image_url, caption?, is_primary? }, ...] }
 */
async function create(req, res) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { data, images } = body;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return res.status(400).json({ success: false, message: 'Missing or invalid record data' });
    }
    const imgCheck = validateImagesPayload(images);
    if (imgCheck.error) {
      return res.status(400).json({ success: false, message: imgCheck.error });
    }
    // Do not trust client‑supplied created_by; use authenticated admin ID
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const safeData = { ...data, created_by: req.user.id };
    const created = await heritageService.createRecord(safeData, imgCheck.value || []);
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    console.error('Heritage create error:', err);
    if (err.message.includes('Invalid') || err.message.includes('Missing')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PUT /api/heritage/:id
 * ADMIN‑only – update an existing record.
 * Expected body: { data: { ...fields to update... }, images: [ ... ] }
 */
async function update(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid id parameter' });
    }
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { data, images } = body;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return res.status(400).json({ success: false, message: 'Missing or invalid record data' });
    }
    const imgCheck = validateImagesPayload(images);
    if (imgCheck.error) {
      return res.status(400).json({ success: false, message: imgCheck.error });
    }
    // Ensure created_by cannot be changed
    const safeData = { ...data };
    if (Object.prototype.hasOwnProperty.call(safeData, 'created_by')) {
      delete safeData.created_by;
    }
    const updated = await heritageService.updateRecord(id, safeData, imgCheck.value);
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    console.error('Heritage update error:', err);
    if (err.message.includes('Invalid')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err.message.includes('not found')) {
      return res.status(404).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/heritage/admin/records/:id/status
 * ADMIN-only – update heritage record publication status (Draft, Published, Archived).
 */
async function updateStatus(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid id parameter' });
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { status } = body;
    if (!status || typeof status !== 'string') {
      return res.status(400).json({
        success: false,
        message: `Status is required; allowed: ${heritageService.VALID_ADMIN_STATUSES.join(', ')}`,
      });
    }
    const updated = await heritageService.updateRecordStatus(id, status);
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    console.error('Heritage status update error:', err);
    if (err.message.includes('Invalid')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err.message.includes('not found')) {
      return res.status(404).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * DELETE /api/heritage/:id
 * ADMIN‑only – deletion is not permitted; respond with 403.
 */
async function remove(req, res) {
  return res.status(403).json({
    success: false,
    message: 'Deletion of heritage records is not permitted',
  });
}


module.exports = {
  list,
  listCategories,
  listAdmin,
  getAdminById,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
