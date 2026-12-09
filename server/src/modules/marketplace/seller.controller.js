const sellerService = require('./seller.service');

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
 * GET /api/sellers/me/application
 */
async function getMyApplication(req, res) {
  try {
    const application = await sellerService.getMySellerApplication(req.user.id);
    return res.status(200).json({
      success: true,
      data: application,
    });
  } catch (err) {
    console.error('Get seller application error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * POST /api/sellers/apply
 */
async function apply(req, res) {
  try {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};

    const {
      shop_name,
      origin_district_id,
      description,
      business_registration_ref,
      notes,
    } = body;

    if (typeof shop_name !== 'string' || !shop_name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Shop name is required',
      });
    }
    const cleanShopName = shop_name.trim();
    if (cleanShopName.length < 3 || cleanShopName.length > 150) {
      return res.status(400).json({
        success: false,
        message: 'Shop name must be between 3 and 150 characters',
      });
    }

    const parsedDistrictId = parsePositiveInt(origin_district_id);
    if (!parsedDistrictId) {
      return res.status(400).json({
        success: false,
        message: 'Valid origin_district_id is required',
      });
    }

    if (
      typeof business_registration_ref !== 'string' ||
      !business_registration_ref.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Business registration reference is required',
      });
    }
    const cleanRegRef = business_registration_ref.trim();
    if (cleanRegRef.length < 3 || cleanRegRef.length > 255) {
      return res.status(400).json({
        success: false,
        message:
          'Business registration reference must be between 3 and 255 characters',
      });
    }

    let cleanDescription = null;
    if (description !== undefined && description !== null) {
      if (typeof description !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Shop description must be text',
        });
      }
      const trimmed = description.trim();
      if (trimmed.length > 2000) {
        return res.status(400).json({
          success: false,
          message: 'Shop description must not exceed 2000 characters',
        });
      }
      cleanDescription = trimmed || null;
    }

    let cleanNotes = null;
    if (notes !== undefined && notes !== null) {
      if (typeof notes !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Application notes must be text',
        });
      }
      const trimmed = notes.trim();
      if (trimmed.length > 1000) {
        return res.status(400).json({
          success: false,
          message: 'Application notes must not exceed 1000 characters',
        });
      }
      cleanNotes = trimmed || null;
    }

    const application = await sellerService.submitSellerApplication(req.user.id, {
      shop_name: cleanShopName,
      origin_district_id: parsedDistrictId,
      description: cleanDescription,
      business_registration_ref: cleanRegRef,
      notes: cleanNotes,
    });

    return res.status(201).json({
      success: true,
      message: 'Seller application submitted and pending review',
      data: application,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Submit seller application error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/admin/sellers/applications
 */
async function listApplicationsAdmin(req, res) {
  try {
    const { status, q, search, limit, offset } = req.query;

    let normalizedStatus;
    if (status !== undefined && status !== '' && String(status).trim().toUpperCase() !== 'ALL') {
      normalizedStatus = sellerService.normalizeVerificationStatus(status);
      if (!normalizedStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid status; allowed: ${sellerService.VALID_VERIFICATION_STATUSES.join(', ')}, ALL`,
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
      if (trimmed) keyword = trimmed;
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

    const { applications, total } =
      await sellerService.listSellerApplicationsForAdmin({
        status: normalizedStatus,
        q: keyword,
        limit: lim,
        offset: off,
        reviewerUserId: req.user.id,
      });

    return res.status(200).json({
      success: true,
      data: applications,
      pagination: { total, limit: lim, offset: off },
    });
  } catch (err) {
    console.error('Admin list seller applications error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/admin/sellers/applications/:id
 */
async function getApplicationByIdAdmin(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid application id parameter' });
    }

    const application = await sellerService.getSellerApplicationByIdForAdmin(
      id,
      req.user.id
    );
    if (!application) {
      return res
        .status(404)
        .json({ success: false, message: 'Seller application not found' });
    }

    return res.status(200).json({ success: true, data: application });
  } catch (err) {
    console.error('Admin get seller application error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/admin/sellers/applications/:id/review
 */
async function reviewApplicationAdmin(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid application id parameter' });
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};
    const decision =
      body.decision !== undefined ? body.decision : body.status;

    if (typeof decision !== 'string' || !decision.trim()) {
      return res.status(400).json({
        success: false,
        message: `decision is required; allowed: ${sellerService.REVIEW_DECISIONS.join(', ')}`,
      });
    }

    let cleanNotes;
    if (body.notes !== undefined && body.notes !== null) {
      if (typeof body.notes !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Review notes must be text',
        });
      }
      const trimmed = body.notes.trim();
      if (trimmed.length > 1000) {
        return res.status(400).json({
          success: false,
          message: 'Review notes must not exceed 1000 characters',
        });
      }
      cleanNotes = trimmed || undefined;
    }

    const updated = await sellerService.reviewSellerApplication(id, req.user.id, {
      decision,
      notes: cleanNotes,
    });

    return res.status(200).json({
      success: true,
      message: `Seller application ${updated.status.toLowerCase()}`,
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Admin review seller application error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  getMyApplication,
  apply,
  listApplicationsAdmin,
  getApplicationByIdAdmin,
  reviewApplicationAdmin,
};
