const adminService = require('./admin.service');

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
 * GET /api/admin/overview
 */
async function getOverview(req, res) {
  try {
    const overview = await adminService.getPlatformOverview();
    return res.status(200).json({ success: true, data: overview });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/admin/community/posts
 */
async function listCommunityPosts(req, res) {
  try {
    const { moderation_status, status, user_id, district_id, q, search, sort, limit, offset } = req.query;

    const rawStatus = moderation_status !== undefined ? moderation_status : status;
    let normalizedStatus;
    if (rawStatus !== undefined && rawStatus !== '') {
      normalizedStatus = adminService.normalizeModerationStatus(rawStatus);
      if (!normalizedStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid moderation_status; allowed: ${adminService.VALID_MODERATION_STATUSES.join(', ')}`,
        });
      }
    }

    let parsedUserId;
    if (user_id !== undefined && user_id !== '') {
      parsedUserId = parsePositiveInt(user_id);
      if (parsedUserId === null) {
        return res.status(400).json({ success: false, message: 'Invalid user_id; must be a positive integer' });
      }
    }

    let parsedDistrictId;
    if (district_id !== undefined && district_id !== '') {
      parsedDistrictId = parsePositiveInt(district_id);
      if (parsedDistrictId === null) {
        return res.status(400).json({ success: false, message: 'Invalid district_id; must be a positive integer' });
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
      if (typeof sort !== 'string' || !Object.prototype.hasOwnProperty.call(adminService.POST_SORT_OPTIONS, sort)) {
        return res.status(400).json({
          success: false,
          message: `Invalid sort option; allowed: ${Object.keys(adminService.POST_SORT_OPTIONS).join(', ')}`,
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

    const { posts, total } = await adminService.listCommunityPosts({
      moderation_status: normalizedStatus,
      user_id: parsedUserId,
      district_id: parsedDistrictId,
      q: keyword,
      sort: sortKey,
      limit: lim,
      offset: off,
    });

    return res.status(200).json({
      success: true,
      data: posts,
      pagination: { total, limit: lim, offset: off },
    });
  } catch (err) {
    console.error('Admin list community posts error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/admin/community/posts/:id
 */
async function getCommunityPostById(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }
    const post = await adminService.getCommunityPostById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    return res.status(200).json({ success: true, data: post });
  } catch (err) {
    console.error('Admin get community post error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/admin/community/posts/:id/moderate
 * Body: { moderation_status: 'APPROVED' | 'REJECTED' | 'PENDING' } (or { status })
 */
async function moderateCommunityPost(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const targetStatus = body.moderation_status !== undefined ? body.moderation_status : body.status;

    if (!targetStatus || typeof targetStatus !== 'string') {
      return res.status(400).json({
        success: false,
        message: `moderation_status is required; allowed: ${adminService.VALID_MODERATION_STATUSES.join(', ')}`,
      });
    }

    const updated = await adminService.moderateCommunityPost(postId, targetStatus);
    return res.status(200).json({
      success: true,
      message: `Post moderation status updated to ${updated.moderation_status}`,
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Admin moderate community post error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/admin/community/reports
 */
async function listCommunityReports(req, res) {
  try {
    const { status, target_type, limit, offset } = req.query;

    let normalizedStatus;
    if (
      status !== undefined &&
      status !== '' &&
      String(status).trim().toUpperCase() !== 'ALL'
    ) {
      normalizedStatus = adminService.normalizeReportStatus(status);
      if (!normalizedStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid status; allowed: ${adminService.VALID_REPORT_STATUSES.join(', ')}, ALL`,
        });
      }
    }

    let normalizedTargetType;
    if (
      target_type !== undefined &&
      target_type !== '' &&
      String(target_type).trim().toUpperCase() !== 'ALL'
    ) {
      const upperType = String(target_type).trim().toUpperCase();
      if (upperType !== 'POST' && upperType !== 'COMMENT') {
        return res.status(400).json({
          success: false,
          message: 'Invalid target_type; allowed: POST, COMMENT, ALL',
        });
      }
      normalizedTargetType = upperType;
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

    const { reports, total } = await adminService.listCommunityReports({
      status: normalizedStatus,
      target_type: normalizedTargetType,
      limit: lim,
      offset: off,
      reviewerUserId: req.user.id,
    });

    return res.status(200).json({
      success: true,
      data: reports,
      pagination: { total, limit: lim, offset: off },
    });
  } catch (err) {
    console.error('Admin list community reports error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PATCH /api/admin/community/reports/:id/review
 */
async function reviewCommunityReport(req, res) {
  try {
    const reportId = parsePositiveInt(req.params.id);
    if (!reportId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid report id parameter',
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
        message: `decision is required; allowed: ${adminService.REPORT_DECISIONS.join(', ')}`,
      });
    }

    const removeTarget = body.remove_target === true;

    const updated = await adminService.reviewCommunityReport(
      reportId,
      req.user.id,
      { decision, remove_target: removeTarget }
    );

    return res.status(200).json({
      success: true,
      message: `Report ${updated.status.toLowerCase()}`,
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res
        .status(err.statusCode)
        .json({ success: false, message: err.message });
    }
    console.error('Admin review community report error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  getOverview,
  listCommunityPosts,
  getCommunityPostById,
  moderateCommunityPost,
  listCommunityReports,
  reviewCommunityReport,
};
