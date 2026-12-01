// src/modules/heritage/heritage.controller.js
// Express async controllers for the Heritage module.
// They delegate to the service layer defined in heritage.service.js and translate
// service results / errors into appropriate HTTP responses.

const heritageService = require('./heritage.service');


/**
 * GET /api/heritage
 * Public endpoint – list published heritage records with optional pagination
 * and filtering by district_id and category_id.
 */
async function list(req, res) {
  try {
    const { district_id, category_id, limit, offset } = req.query;
    // Validate pagination parameters
    let lim = limit !== undefined ? Number(limit) : 20;
    let off = offset !== undefined ? Number(offset) : 0;
    if (!Number.isInteger(lim) || lim < 0 || lim > 100) {
      return res.status(400).json({ success: false, message: 'Invalid limit; must be integer between 0 and 100' });
    }
    if (!Number.isInteger(off) || off < 0) {
      return res.status(400).json({ success: false, message: 'Invalid offset; must be non‑negative integer' });
    }
    const records = await heritageService.listPublished({
      district_id: district_id ? Number(district_id) : undefined,
      category_id: category_id ? Number(category_id) : undefined,
      limit: lim,
      offset: off,
    });
    return res.status(200).json({ success: true, data: records });
  } catch (err) {
    console.error('Heritage list error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/heritage/:id
 * Public endpoint – fetch a single published record (including its images).
 */
async function getById(req, res) {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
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

/**
 * POST /api/heritage
 * ADMIN‑only – create a new heritage record.
 * Expected body: { data: { ...record fields... }, images: [{ image_url, caption?, is_primary? }, ...] }
 */
async function create(req, res) {
  try {
    const { data, images } = req.body;
    if (!data || typeof data !== 'object') {
      return res.status(400).json({ success: false, message: 'Missing or invalid record data' });
    }
    // Image payload validation
    if (images !== undefined) {
      if (!Array.isArray(images)) {
        return res.status(400).json({ success: false, message: 'Images must be an array' });
      }
      if (images.length > 20) {
        return res.status(400).json({ success: false, message: 'Maximum of 20 images allowed' });
      }
      for (const img of images) {
        if (typeof img !== 'object' || img === null) {
          return res.status(400).json({ success: false, message: 'Each image must be an object' });
        }
        if (!img.image_url || typeof img.image_url !== 'string' || img.image_url.trim() === '') {
          return res.status(400).json({ success: false, message: 'Each image must have a non‑empty image_url string' });
        }
        if (img.caption !== undefined && typeof img.caption !== 'string') {
          return res.status(400).json({ success: false, message: 'Image caption must be a string' });
        }
        if (img.is_primary !== undefined && typeof img.is_primary !== 'boolean' && img.is_primary !== 0 && img.is_primary !== 1) {
          return res.status(400).json({ success: false, message: 'is_primary must be boolean or 0/1' });
        }
      }
    }
    // Do not trust client‑supplied created_by; use authenticated admin ID
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const safeData = { ...data, created_by: req.user.id };
    const created = await heritageService.createRecord(safeData, images || []);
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
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid id parameter' });
    }
    const { data, images } = req.body;
    if (!data || typeof data !== 'object') {
      return res.status(400).json({ success: false, message: 'Missing or invalid record data' });
    }
    // Image payload validation (same as create)
    if (images !== undefined) {
      if (!Array.isArray(images)) {
        return res.status(400).json({ success: false, message: 'Images must be an array' });
      }
      if (images.length > 20) {
        return res.status(400).json({ success: false, message: 'Maximum of 20 images allowed' });
      }
      for (const img of images) {
        if (typeof img !== 'object' || img === null) {
          return res.status(400).json({ success: false, message: 'Each image must be an object' });
        }
        if (!img.image_url || typeof img.image_url !== 'string' || img.image_url.trim() === '') {
          return res.status(400).json({ success: false, message: 'Each image must have a non‑empty image_url string' });
        }
        if (img.caption !== undefined && typeof img.caption !== 'string') {
          return res.status(400).json({ success: false, message: 'Image caption must be a string' });
        }
        if (img.is_primary !== undefined && typeof img.is_primary !== 'boolean' && img.is_primary !== 0 && img.is_primary !== 1) {
          return res.status(400).json({ success: false, message: 'is_primary must be boolean or 0/1' });
        }
      }
    }
    // Ensure created_by cannot be changed
    if (Object.prototype.hasOwnProperty.call(data, 'created_by')) {
      delete data.created_by;
    }
    const updated = await heritageService.updateRecord(id, data, images);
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
  getById,
  create,
  update,
  remove,

};
