const adminManagementService = require('./adminManagement.service');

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

function parseBoolFilter(val) {
  if (val === undefined || val === '' || String(val).toUpperCase() === 'ALL') return undefined;
  const s = String(val).trim().toLowerCase();
  if (s === '1' || s === 'true' || s === 'published' || s === 'active') return 1;
  if (s === '0' || s === 'false' || s === 'unpublished' || s === 'draft' || s === 'inactive' || s === 'suspended') return 0;
  return null;
}

function parsePagination(query, defaultLimit = 20) {
  let limit = defaultLimit;
  if (query.limit !== undefined && query.limit !== '') {
    limit = parsePositiveInt(query.limit);
    if (limit === null || limit > 100) {
      return { error: 'Invalid limit; must be between 1 and 100' };
    }
  }
  let offset = 0;
  if (query.offset !== undefined && query.offset !== '') {
    offset = parseNonNegativeInt(query.offset);
    if (offset === null) {
      return { error: 'Invalid offset; must be a non-negative integer' };
    }
  }
  return { limit, offset };
}

function handleError(res, err, label) {
  if (err.statusCode) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }
  console.error(`${label}:`, err);
  return res.status(500).json({ success: false, message: 'Server error' });
}

async function listUsers(req, res) {
  try {
    const pg = parsePagination(req.query);
    if (pg.error) return res.status(400).json({ success: false, message: pg.error });

    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    const role = typeof req.query.role === 'string' && req.query.role.trim() && req.query.role.toUpperCase() !== 'ALL'
      ? req.query.role.trim().toUpperCase()
      : undefined;
    const rawStatus = req.query.account_status;
    let account_status;
    if (rawStatus !== undefined && rawStatus !== '' && String(rawStatus).toUpperCase() !== 'ALL') {
      account_status = String(rawStatus).trim().toUpperCase();
      if (!adminManagementService.VALID_ACCOUNT_STATUSES.includes(account_status)) {
        return res.status(400).json({ success: false, message: 'Invalid account_status filter' });
      }
    }

    const { users, total } = await adminManagementService.listUsers({
      q: q || undefined,
      role,
      account_status,
      limit: pg.limit,
      offset: pg.offset,
    });
    return res.status(200).json({ success: true, data: users, pagination: { total, limit: pg.limit, offset: pg.offset } });
  } catch (err) {
    return handleError(res, err, 'Admin list users error');
  }
}

async function listRoles(_req, res) {
  try {
    const roles = await adminManagementService.listRoles();
    return res.status(200).json({ success: true, data: roles });
  } catch (err) {
    return handleError(res, err, 'Admin list roles error');
  }
}

async function updateUserStatus(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid user id' });
    const status = req.body?.account_status ?? req.body?.status;
    const updated = await adminManagementService.updateUserStatus(id, req.user.id, status);
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err, 'Admin update user status error');
  }
}

async function updateUserRoles(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid user id' });
    const updated = await adminManagementService.updateUserRoles(id, req.user.id, req.body?.roles);
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err, 'Admin update user roles error');
  }
}

async function listDestinations(req, res) {
  try {
    const pg = parsePagination(req.query);
    if (pg.error) return res.status(400).json({ success: false, message: pg.error });

    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    const division_id = req.query.division_id ? parsePositiveInt(req.query.division_id) : undefined;
    const district_id = req.query.district_id ? parsePositiveInt(req.query.district_id) : undefined;
    const category_id = req.query.category_id ? parsePositiveInt(req.query.category_id) : undefined;
    const is_published = parseBoolFilter(req.query.is_published);
    if (is_published === null) {
      return res.status(400).json({ success: false, message: 'Invalid is_published filter' });
    }

    const { destinations, total } = await adminManagementService.listDestinations({
      q: q || undefined,
      division_id: division_id || undefined,
      district_id: district_id || undefined,
      category_id: category_id || undefined,
      is_published,
      limit: pg.limit,
      offset: pg.offset,
    });
    return res.status(200).json({ success: true, data: destinations, pagination: { total, limit: pg.limit, offset: pg.offset } });
  } catch (err) {
    return handleError(res, err, 'Admin list destinations error');
  }
}

async function getDestinationById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid destination id' });
    const destination = await adminManagementService.getDestinationById(id);
    if (!destination) return res.status(404).json({ success: false, message: 'Destination not found' });
    return res.status(200).json({ success: true, data: destination });
  } catch (err) {
    return handleError(res, err, 'Admin get destination error');
  }
}

async function createDestination(req, res) {
  try {
    const created = await adminManagementService.createDestination(req.body);
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return handleError(res, err, 'Admin create destination error');
  }
}

async function updateDestination(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid destination id' });
    const updated = await adminManagementService.updateDestination(id, req.body);
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err, 'Admin update destination error');
  }
}

async function updateDestinationPublish(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid destination id' });
    const raw = req.body?.is_published;
    if (raw === undefined) {
      return res.status(400).json({ success: false, message: 'is_published boolean is required' });
    }
    const updated = await adminManagementService.updateDestinationPublish(id, Boolean(raw));
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err, 'Admin toggle destination publish error');
  }
}

async function deleteDestination(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid destination id' });
    const result = await adminManagementService.deleteDestination(id);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return handleError(res, err, 'Admin delete destination error');
  }
}

async function listProducts(req, res) {
  try {
    const pg = parsePagination(req.query);
    if (pg.error) return res.status(400).json({ success: false, message: pg.error });

    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    const category_id = req.query.category_id ? parsePositiveInt(req.query.category_id) : undefined;
    const seller_id = req.query.seller_id ? parsePositiveInt(req.query.seller_id) : undefined;
    const is_published = parseBoolFilter(req.query.is_published);
    if (is_published === null) {
      return res.status(400).json({ success: false, message: 'Invalid is_published filter' });
    }

    const { products, total } = await adminManagementService.listProducts({
      q: q || undefined,
      category_id: category_id || undefined,
      seller_id: seller_id || undefined,
      is_published,
      limit: pg.limit,
      offset: pg.offset,
    });
    return res.status(200).json({ success: true, data: products, pagination: { total, limit: pg.limit, offset: pg.offset } });
  } catch (err) {
    return handleError(res, err, 'Admin list products error');
  }
}

async function updateProductPublish(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid product id' });
    if (req.body?.is_published === undefined) {
      return res.status(400).json({ success: false, message: 'is_published boolean is required' });
    }
    const updated = await adminManagementService.updateProductPublish(id, Boolean(req.body.is_published));
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err, 'Admin toggle product publish error');
  }
}

async function deleteProduct(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid product id' });
    const result = await adminManagementService.deleteProduct(id);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return handleError(res, err, 'Admin delete product error');
  }
}

async function listSellersSummary(_req, res) {
  try {
    const sellers = await adminManagementService.listSellersSummary();
    return res.status(200).json({ success: true, data: sellers });
  } catch (err) {
    return handleError(res, err, 'Admin list sellers summary error');
  }
}

async function updateSellerActive(req, res) {
  try {
    const sellerId = parsePositiveInt(req.params.sellerId);
    if (!sellerId) return res.status(400).json({ success: false, message: 'Invalid seller id' });
    if (req.body?.is_active === undefined) {
      return res.status(400).json({ success: false, message: 'is_active boolean is required' });
    }
    const updated = await adminManagementService.updateSellerActive(sellerId, Boolean(req.body.is_active));
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err, 'Admin toggle seller active error');
  }
}

async function listVerifiedGuides(req, res) {
  try {
    const pg = parsePagination(req.query);
    if (pg.error) return res.status(400).json({ success: false, message: pg.error });

    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    const division_id = req.query.division_id ? parsePositiveInt(req.query.division_id) : undefined;
    const district_id = req.query.district_id ? parsePositiveInt(req.query.district_id) : undefined;
    const is_active = parseBoolFilter(req.query.is_active);
    if (is_active === null) {
      return res.status(400).json({ success: false, message: 'Invalid is_active filter' });
    }

    const { guides, total } = await adminManagementService.listVerifiedGuides({
      q: q || undefined,
      division_id: division_id || undefined,
      district_id: district_id || undefined,
      is_active,
      limit: pg.limit,
      offset: pg.offset,
    });
    return res.status(200).json({ success: true, data: guides, pagination: { total, limit: pg.limit, offset: pg.offset } });
  } catch (err) {
    return handleError(res, err, 'Admin list verified guides error');
  }
}

async function updateGuideActive(req, res) {
  try {
    const guideId = parsePositiveInt(req.params.guideId);
    if (!guideId) return res.status(400).json({ success: false, message: 'Invalid guide id' });
    if (req.body?.is_active === undefined) {
      return res.status(400).json({ success: false, message: 'is_active boolean is required' });
    }
    const updated = await adminManagementService.updateGuideActive(guideId, Boolean(req.body.is_active));
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err, 'Admin toggle guide active error');
  }
}

async function listGuideBookings(req, res) {
  try {
    const pg = parsePagination(req.query);
    if (pg.error) return res.status(400).json({ success: false, message: pg.error });

    const rawStatus = req.query.status;
    let status;
    if (rawStatus !== undefined && rawStatus !== '' && String(rawStatus).toUpperCase() !== 'ALL') {
      status = String(rawStatus).trim().toUpperCase();
      if (!adminManagementService.VALID_BOOKING_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid booking status filter' });
      }
    }

    const { bookings, total } = await adminManagementService.listGuideBookings({
      status,
      limit: pg.limit,
      offset: pg.offset,
    });
    return res.status(200).json({ success: true, data: bookings, pagination: { total, limit: pg.limit, offset: pg.offset } });
  } catch (err) {
    return handleError(res, err, 'Admin list guide bookings error');
  }
}

module.exports = {
  listUsers,
  listRoles,
  updateUserStatus,
  updateUserRoles,
  listDestinations,
  getDestinationById,
  createDestination,
  updateDestination,
  updateDestinationPublish,
  deleteDestination,
  listProducts,
  updateProductPublish,
  deleteProduct,
  listSellersSummary,
  updateSellerActive,
  listVerifiedGuides,
  updateGuideActive,
  listGuideBookings,
};
