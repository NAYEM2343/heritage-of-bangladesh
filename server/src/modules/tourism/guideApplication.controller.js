const guideApplicationService = require('./guideApplication.service');

const FORBIDDEN_GUIDE_FIELDS = ['user_id', 'is_verified', 'id', 'status'];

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

function parsePositiveRate(val) {
  if (typeof val !== 'string' && typeof val !== 'number') return null;
  const str = String(val).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0 || num > 9999999.99) return null;
  return Number(num.toFixed(2));
}

function validateExpertisePayload(expertise) {
  if (expertise === undefined) return { value: undefined };
  if (!Array.isArray(expertise)) {
    return { error: 'expertise must be an array' };
  }
  if (expertise.length > 12) {
    return { error: 'Maximum of 12 expertise entries allowed' };
  }

  const cleaned = [];
  for (const entry of expertise) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      return { error: 'Each expertise entry must be an object' };
    }
    if (typeof entry.specialty !== 'string' || !entry.specialty.trim()) {
      return { error: 'Each expertise entry requires a specialty string' };
    }
    const specialty = entry.specialty.trim();
    if (specialty.length < 2 || specialty.length > 120) {
      return {
        error: 'Each expertise specialty must be between 2 and 120 characters',
      };
    }

    let districtId = null;
    if (
      entry.district_id !== undefined &&
      entry.district_id !== null &&
      String(entry.district_id).trim() !== ''
    ) {
      districtId = parsePositiveInt(entry.district_id);
      if (!districtId) {
        return {
          error: 'Expertise district_id must be a positive integer when provided',
        };
      }
    }

    cleaned.push({ district_id: districtId, specialty });
  }

  return { value: cleaned };
}

/**
 * GET /api/guides/me/application
 */
async function getMyApplication(req, res) {
  try {
    const application = await guideApplicationService.getMyGuideApplication(
      req.user.id
    );
    return res.status(200).json({
      success: true,
      data: application,
    });
  } catch (err) {
    console.error('Get guide application error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * POST /api/guides/apply
 */
async function apply(req, res) {
  try {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};

    for (const forbidden of FORBIDDEN_GUIDE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, forbidden)) {
        return res.status(400).json({
          success: false,
          message: `Field '${forbidden}' cannot be set via application`,
        });
      }
    }

    const parsedDistrictId = parsePositiveInt(body.primary_district_id);
    if (!parsedDistrictId) {
      return res.status(400).json({
        success: false,
        message: 'Valid primary_district_id is required',
      });
    }

    if (typeof body.bio !== 'string' || !body.bio.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Guide bio is required',
      });
    }
    const cleanBio = body.bio.trim();
    if (cleanBio.length < 20 || cleanBio.length > 3000) {
      return res.status(400).json({
        success: false,
        message: 'Guide bio must be between 20 and 3000 characters',
      });
    }

    if (typeof body.languages !== 'string' || !body.languages.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Spoken languages are required',
      });
    }
    const cleanLanguages = body.languages.trim();
    if (cleanLanguages.length < 2 || cleanLanguages.length > 255) {
      return res.status(400).json({
        success: false,
        message: 'Languages must be between 2 and 255 characters',
      });
    }

    const parsedExperience =
      body.experience_years === undefined || body.experience_years === ''
        ? 0
        : parseNonNegativeInt(body.experience_years);
    if (parsedExperience === null || parsedExperience > 80) {
      return res.status(400).json({
        success: false,
        message: 'experience_years must be an integer between 0 and 80',
      });
    }

    const parsedRate = parsePositiveRate(body.daily_rate);
    if (parsedRate === null) {
      return res.status(400).json({
        success: false,
        message: 'daily_rate must be a positive amount with up to 2 decimals',
      });
    }

    if (
      typeof body.document_reference !== 'string' ||
      !body.document_reference.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Verification document reference is required',
      });
    }
    const cleanDocRef = body.document_reference.trim();
    if (cleanDocRef.length < 3 || cleanDocRef.length > 255) {
      return res.status(400).json({
        success: false,
        message: 'document_reference must be between 3 and 255 characters',
      });
    }

    let cleanNotes = null;
    if (body.notes !== undefined && body.notes !== null) {
      if (typeof body.notes !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'notes must be a string',
        });
      }
      const trimmed = body.notes.trim();
      if (trimmed.length > 1000) {
        return res.status(400).json({
          success: false,
          message: 'notes must not exceed 1000 characters',
        });
      }
      cleanNotes = trimmed || null;
    }

    const expCheck = validateExpertisePayload(body.expertise);
    if (expCheck.error) {
      return res.status(400).json({ success: false, message: expCheck.error });
    }

    const application = await guideApplicationService.submitGuideApplication(
      req.user.id,
      {
        primary_district_id: parsedDistrictId,
        bio: cleanBio,
        languages: cleanLanguages,
        experience_years: parsedExperience,
        daily_rate: parsedRate,
        document_reference: cleanDocRef,
        notes: cleanNotes,
        expertise: expCheck.value || [],
      }
    );

    return res.status(201).json({
      success: true,
      message: 'Guide application submitted and pending review',
      data: application,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Submit guide application error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/guides/me/profile
 */
async function getMyProfile(req, res) {
  return res.status(200).json({
    success: true,
    data: req.guide,
  });
}

/**
 * PUT /api/guides/me/profile
 */
async function updateMyProfile(req, res) {
  try {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};

    for (const forbidden of FORBIDDEN_GUIDE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, forbidden)) {
        return res.status(400).json({
          success: false,
          message: `Field '${forbidden}' cannot be modified by guide`,
        });
      }
    }

    const {
      primary_district_id,
      bio,
      languages,
      experience_years,
      daily_rate,
      is_active,
      expertise,
    } = body;

    if (
      primary_district_id === undefined &&
      bio === undefined &&
      languages === undefined &&
      experience_years === undefined &&
      daily_rate === undefined &&
      is_active === undefined &&
      expertise === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one profile field to update',
      });
    }

    let parsedDistrictId;
    if (primary_district_id !== undefined) {
      parsedDistrictId = parsePositiveInt(primary_district_id);
      if (!parsedDistrictId) {
        return res.status(400).json({
          success: false,
          message: 'Valid primary_district_id is required',
        });
      }
    }

    let cleanBio;
    if (bio !== undefined) {
      if (typeof bio !== 'string' || bio.trim().length < 20 || bio.trim().length > 3000) {
        return res.status(400).json({
          success: false,
          message: 'Guide bio must be between 20 and 3000 characters',
        });
      }
      cleanBio = bio.trim();
    }

    let cleanLanguages;
    if (languages !== undefined) {
      if (
        typeof languages !== 'string' ||
        languages.trim().length < 2 ||
        languages.trim().length > 255
      ) {
        return res.status(400).json({
          success: false,
          message: 'Languages must be between 2 and 255 characters',
        });
      }
      cleanLanguages = languages.trim();
    }

    let parsedExp;
    if (experience_years !== undefined) {
      parsedExp = parseNonNegativeInt(experience_years);
      if (parsedExp === null || parsedExp > 80) {
        return res.status(400).json({
          success: false,
          message: 'experience_years must be an integer between 0 and 80',
        });
      }
    }

    let parsedRate;
    if (daily_rate !== undefined) {
      parsedRate = parsePositiveRate(daily_rate);
      if (parsedRate === null) {
        return res.status(400).json({
          success: false,
          message: 'daily_rate must be a positive amount with up to 2 decimals',
        });
      }
    }

    let parsedIsActive;
    if (is_active !== undefined) {
      if (typeof is_active !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'is_active must be a boolean',
        });
      }
      parsedIsActive = is_active;
    }

    const expCheck = validateExpertisePayload(expertise);
    if (expCheck.error) {
      return res.status(400).json({ success: false, message: expCheck.error });
    }

    const updated = await guideApplicationService.updateMyGuideProfile(
      req.guide.guide_id,
      req.user.id,
      {
        primary_district_id: parsedDistrictId,
        bio: cleanBio,
        languages: cleanLanguages,
        experience_years: parsedExp,
        daily_rate: parsedRate,
        is_active: parsedIsActive,
        expertise: expCheck.value,
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Guide profile updated successfully',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Update guide profile error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/admin/guides/applications
 */
async function listApplicationsAdmin(req, res) {
  try {
    const { status, q, search, limit, offset } = req.query;

    let normalizedStatus;
    if (
      status !== undefined &&
      status !== '' &&
      String(status).trim().toUpperCase() !== 'ALL'
    ) {
      normalizedStatus =
        guideApplicationService.normalizeVerificationStatus(status);
      if (!normalizedStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid status; allowed: ${guideApplicationService.VALID_VERIFICATION_STATUSES.join(', ')}, ALL`,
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
      await guideApplicationService.listGuideApplicationsForAdmin({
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
    console.error('Admin list guide applications error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/admin/guides/applications/:id
 */
async function getApplicationByIdAdmin(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application id parameter',
      });
    }

    const application =
      await guideApplicationService.getGuideApplicationByIdForAdmin(
        id,
        req.user.id
      );
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Guide application not found',
      });
    }

    return res.status(200).json({ success: true, data: application });
  } catch (err) {
    console.error('Admin get guide application error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/admin/guides/applications/:id/review
 */
async function reviewApplicationAdmin(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application id parameter',
      });
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};
    const decision = body.decision !== undefined ? body.decision : body.status;

    if (typeof decision !== 'string' || !decision.trim()) {
      return res.status(400).json({
        success: false,
        message: `decision is required; allowed: ${guideApplicationService.REVIEW_DECISIONS.join(', ')}`,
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

    const updated = await guideApplicationService.reviewGuideApplication(
      id,
      req.user.id,
      { decision, notes: cleanNotes }
    );

    return res.status(200).json({
      success: true,
      message: `Guide application ${updated.status.toLowerCase()}`,
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Admin review guide application error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  getMyApplication,
  apply,
  getMyProfile,
  updateMyProfile,
  listApplicationsAdmin,
  getApplicationByIdAdmin,
  reviewApplicationAdmin,
};
