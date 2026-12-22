const { isSafeImageUrl } = require('../../utils/urlValidator');
const postService = require('./post.service');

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

function validateImagesPayload(images) {
  if (images === undefined) return { value: undefined };
  if (!Array.isArray(images)) {
    return { error: 'images must be an array' };
  }
  if (images.length > 10) {
    return { error: 'Maximum of 10 images allowed per request' };
  }
  const cleanImages = [];
  for (const img of images) {
    if (typeof img !== 'object' || img === null || Array.isArray(img)) {
      return { error: 'Each image must be an object' };
    }
    if (typeof img.image_url !== 'string' || img.image_url.trim() === '') {
      return { error: 'Each image must have a non-empty image_url string' };
    }
    const cleanUrl = img.image_url.trim();
    if (cleanUrl.length > 255) {
      return { error: 'image_url must not exceed 255 characters' };
    }
    if (!isSafeImageUrl(cleanUrl)) {
      return { error: 'image_url must be a relative path starting with / or an http/https URL' };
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
    cleanImages.push({ image_url: cleanUrl, caption: cleanCaption });
  }
  return { value: cleanImages };
}

function validateDistrictIdsPayload(districtIds) {
  if (districtIds === undefined) return { value: undefined };
  if (!Array.isArray(districtIds)) {
    return { error: 'district_ids must be an array' };
  }
  if (districtIds.length > 10) {
    return { error: 'Maximum of 10 districts can be tagged per post' };
  }
  const uniqueIds = [];
  const seen = new Set();
  for (const id of districtIds) {
    const parsed = parsePositiveInt(id);
    if (!parsed) {
      return { error: 'Each district_id must be a positive integer' };
    }
    if (!seen.has(parsed)) {
      seen.add(parsed);
      uniqueIds.push(parsed);
    }
  }
  return { value: uniqueIds };
}

/**
 * GET /api/community/posts
 */
async function list(req, res) {
  try {
    const { district_id, user_id, q, search, sort, limit, offset } = req.query;

    let parsedDistrictId;
    if (district_id !== undefined && district_id !== '') {
      parsedDistrictId = parsePositiveInt(district_id);
      if (parsedDistrictId === null) {
        return res.status(400).json({ success: false, message: 'Invalid district_id; must be a positive integer' });
      }
    }

    let parsedUserId;
    if (user_id !== undefined && user_id !== '') {
      parsedUserId = parsePositiveInt(user_id);
      if (parsedUserId === null) {
        return res.status(400).json({ success: false, message: 'Invalid user_id; must be a positive integer' });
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
      if (typeof sort !== 'string' || !Object.prototype.hasOwnProperty.call(postService.SORT_OPTIONS, sort)) {
        return res.status(400).json({
          success: false,
          message: `Invalid sort option; allowed: ${Object.keys(postService.SORT_OPTIONS).join(', ')}`,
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

    const { posts, total } = await postService.listApprovedPosts({
      district_id: parsedDistrictId,
      user_id: parsedUserId,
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
    console.error('List community posts error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/community/posts/:id
 */
async function getById(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }
    const post = await postService.getApprovedPostById(
      postId,
      undefined,
      req.user?.id || null
    );
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    return res.status(200).json({ success: true, data: post });
  } catch (err) {
    console.error('Get community post error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * POST /api/community/posts
 */
async function create(req, res) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { title, content, images, district_ids } = body;

    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }
    const cleanTitle = title.trim();
    if (cleanTitle.length > 180) {
      return res.status(400).json({ success: false, message: 'Title must not exceed 180 characters' });
    }

    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Content is required' });
    }
    const cleanContent = content.trim();
    if (cleanContent.length > 10000) {
      return res.status(400).json({ success: false, message: 'Content must not exceed 10000 characters' });
    }

    const imgCheck = validateImagesPayload(images);
    if (imgCheck.error) {
      return res.status(400).json({ success: false, message: imgCheck.error });
    }

    const distCheck = validateDistrictIdsPayload(district_ids);
    if (distCheck.error) {
      return res.status(400).json({ success: false, message: distCheck.error });
    }

    const created = await postService.createPost(req.user.id, {
      title: cleanTitle,
      content: cleanContent,
      images: imgCheck.value || [],
      district_ids: distCheck.value || [],
    });

    return res.status(201).json({
      success: true,
      message: 'Community post created successfully',
      data: created,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Create community post error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PUT /api/community/posts/:id
 */
async function update(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }

    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { title, content, images, district_ids } = body;

    if (
      title === undefined &&
      content === undefined &&
      images === undefined &&
      district_ids === undefined
    ) {
      return res.status(400).json({ success: false, message: 'Provide at least one field to update' });
    }

    let cleanTitle;
    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ success: false, message: 'Title cannot be empty' });
      }
      cleanTitle = title.trim();
      if (cleanTitle.length > 180) {
        return res.status(400).json({ success: false, message: 'Title must not exceed 180 characters' });
      }
    }

    let cleanContent;
    if (content !== undefined) {
      if (typeof content !== 'string' || !content.trim()) {
        return res.status(400).json({ success: false, message: 'Content cannot be empty' });
      }
      cleanContent = content.trim();
      if (cleanContent.length > 10000) {
        return res.status(400).json({ success: false, message: 'Content must not exceed 10000 characters' });
      }
    }

    const imgCheck = validateImagesPayload(images);
    if (imgCheck.error) {
      return res.status(400).json({ success: false, message: imgCheck.error });
    }

    const distCheck = validateDistrictIdsPayload(district_ids);
    if (distCheck.error) {
      return res.status(400).json({ success: false, message: distCheck.error });
    }

    const updated = await postService.updatePost(postId, req.user.id, {
      title: cleanTitle,
      content: cleanContent,
      images: imgCheck.value,
      district_ids: distCheck.value,
    });

    return res.status(200).json({
      success: true,
      message: 'Community post updated successfully',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Update community post error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * DELETE /api/community/posts/:id
 */
async function remove(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }
    await postService.deletePost(postId, req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Community post deleted successfully',
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Delete community post error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/community/posts/:id/comments
 */
async function listComments(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }

    const { limit, offset } = req.query;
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

    const { comments, total } = await postService.listComments(postId, { limit: lim, offset: off });
    return res.status(200).json({
      success: true,
      data: comments,
      pagination: { total, limit: lim, offset: off },
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('List comments error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * POST /api/community/posts/:id/comments
 */
async function addComment(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }

    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { comment_text } = body;

    if (typeof comment_text !== 'string' || !comment_text.trim()) {
      return res.status(400).json({ success: false, message: 'comment_text is required' });
    }
    const cleanComment = comment_text.trim();
    if (cleanComment.length > 2000) {
      return res.status(400).json({ success: false, message: 'comment_text must not exceed 2000 characters' });
    }

    const comment = await postService.createComment(postId, req.user.id, cleanComment);
    return res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: comment,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Add comment error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * DELETE /api/community/posts/:id/comments/:commentId
 */
async function removeComment(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }
    const commentId = parsePositiveInt(req.params.commentId);
    if (!commentId) {
      return res.status(400).json({ success: false, message: 'Invalid commentId parameter' });
    }

    await postService.deleteComment(postId, commentId, req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Delete comment error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * PUT /api/community/posts/:id/comments/:commentId
 */
async function updateComment(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }
    const commentId = parsePositiveInt(req.params.commentId);
    if (!commentId) {
      return res.status(400).json({ success: false, message: 'Invalid commentId parameter' });
    }

    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { comment_text } = body;
    if (typeof comment_text !== 'string' || !comment_text.trim()) {
      return res.status(400).json({ success: false, message: 'comment_text is required' });
    }
    const cleanComment = comment_text.trim();
    if (cleanComment.length > 2000) {
      return res.status(400).json({ success: false, message: 'comment_text must not exceed 2000 characters' });
    }

    const updated = await postService.updateComment(postId, commentId, req.user.id, cleanComment);
    return res.status(200).json({
      success: true,
      message: 'Comment updated successfully',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Update comment error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/community/authors/:id
 */
async function getPublicAuthor(req, res) {
  try {
    const authorId = parsePositiveInt(req.params.id);
    if (!authorId) {
      return res.status(400).json({ success: false, message: 'Invalid author id parameter' });
    }

    const author = await postService.getPublicAuthorProfile(authorId);
    if (!author) {
      return res.status(404).json({ success: false, message: 'Author profile not found' });
    }

    return res.status(200).json({ success: true, data: author });
  } catch (err) {
    console.error('Get public author error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * POST /api/community/reports
 */
async function reportContent(req, res) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { target_type, target_id, reason } = body;

    if (typeof target_type !== 'string') {
      return res.status(400).json({ success: false, message: 'target_type must be POST or COMMENT' });
    }
    const normalizedType = target_type.trim().toUpperCase();
    if (normalizedType !== 'POST' && normalizedType !== 'COMMENT') {
      return res.status(400).json({ success: false, message: 'target_type must be POST or COMMENT' });
    }

    const parsedTargetId = parsePositiveInt(target_id);
    if (!parsedTargetId) {
      return res.status(400).json({ success: false, message: 'Valid positive integer target_id is required' });
    }

    if (typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'reason is required' });
    }
    const cleanReason = reason.trim();
    if (cleanReason.length < 5 || cleanReason.length > 255) {
      return res.status(400).json({ success: false, message: 'reason must be between 5 and 255 characters' });
    }

    const created = await postService.createContentReport(req.user.id, {
      target_type: normalizedType,
      target_id: parsedTargetId,
      reason: cleanReason,
    });

    return res.status(201).json({
      success: true,
      message: 'Content report submitted for moderation review',
      data: created,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Report content error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * POST /api/community/posts/:id/like
 */
async function like(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }

    const result = await postService.likePost(postId, req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Post liked',
      data: result,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Like post error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * DELETE /api/community/posts/:id/like
 */
async function unlike(req, res) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ success: false, message: 'Invalid post id parameter' });
    }

    const result = await postService.unlikePost(postId, req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Post unliked',
      data: result,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Unlike post error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  listComments,
  addComment,
  updateComment,
  removeComment,
  getPublicAuthor,
  reportContent,
  like,
  unlike,
};
