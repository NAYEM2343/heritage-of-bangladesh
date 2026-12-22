const pool = require('../../config/db');

const SORT_OPTIONS = {
  newest: 'cp.created_at DESC, cp.id DESC',
  oldest: 'cp.created_at ASC, cp.id ASC',
  most_liked: 'like_count DESC, cp.created_at DESC, cp.id DESC',
};

/**
 * Helper to batch-attach images and tagged districts to an array of posts.
 */
async function attachPostRelations(connectionOrPool, posts) {
  if (!posts.length) return posts;

  const postIds = posts.map((p) => p.id);

  const [imageRows] = await connectionOrPool.query(
    `SELECT id, post_id, image_url, caption
     FROM post_images
     WHERE post_id IN (?)
     ORDER BY id ASC`,
    [postIds]
  );

  const [districtRows] = await connectionOrPool.query(
    `SELECT pd.post_id, d.id, d.name, d.slug
     FROM post_districts pd
     INNER JOIN districts d ON d.id = pd.district_id
     WHERE pd.post_id IN (?)
     ORDER BY d.name ASC`,
    [postIds]
  );

  const imagesByPost = new Map();
  for (const img of imageRows) {
    if (!imagesByPost.has(img.post_id)) imagesByPost.set(img.post_id, []);
    imagesByPost.get(img.post_id).push({
      id: img.id,
      image_url: img.image_url,
      caption: img.caption,
    });
  }

  const districtsByPost = new Map();
  for (const dist of districtRows) {
    if (!districtsByPost.has(dist.post_id)) districtsByPost.set(dist.post_id, []);
    districtsByPost.get(dist.post_id).push({
      id: dist.id,
      name: dist.name,
      slug: dist.slug,
    });
  }

  for (const post of posts) {
    post.images = imagesByPost.get(post.id) || [];
    post.districts = districtsByPost.get(post.id) || [];
  }

  return posts;
}

/**
 * List publicly visible (APPROVED) community posts with pagination, filters, and search.
 */
async function listApprovedPosts({ district_id, user_id, q, sort = 'newest', limit = 20, offset = 0 }) {
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;
  const where = ['cp.moderation_status = "APPROVED"', "u.account_status = 'ACTIVE'"];
  const params = [];

  if (district_id) {
    where.push('EXISTS (SELECT 1 FROM post_districts pd WHERE pd.post_id = cp.id AND pd.district_id = ?)');
    params.push(district_id);
  }
  if (user_id) {
    where.push('cp.user_id = ?');
    params.push(user_id);
  }
  if (q) {
    const pattern = `%${q}%`;
    where.push('(cp.title LIKE ? OR cp.content LIKE ?)');
    params.push(pattern, pattern);
  }

  const whereClause = `WHERE ${where.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM community_posts cp
     INNER JOIN users u ON u.id = cp.user_id
     ${whereClause}`,
    params
  );
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `SELECT cp.id, cp.user_id, cp.title, cp.content, cp.moderation_status, cp.created_at, cp.updated_at,
            u.full_name AS author_name, up.avatar_url AS author_avatar,
            (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = cp.id) AS like_count,
            (SELECT COUNT(*) FROM post_comments pc WHERE pc.post_id = cp.id) AS comment_count
     FROM community_posts cp
     INNER JOIN users u ON u.id = cp.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  await attachPostRelations(pool, rows);
  return { posts: rows, total };
}

async function getPostByIdInternal(
  postId,
  requireApproved = true,
  connectionOrPool = pool,
  viewerUserId = null
) {
  const statusCondition = requireApproved
    ? `AND cp.moderation_status = "APPROVED" AND u.account_status = 'ACTIVE'`
    : '';
  const [rows] = await connectionOrPool.query(
    `SELECT cp.id, cp.user_id, cp.title, cp.content, cp.moderation_status, cp.created_at, cp.updated_at,
            u.full_name AS author_name, up.avatar_url AS author_avatar,
            (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = cp.id) AS like_count,
            (SELECT COUNT(*) FROM post_comments pc WHERE pc.post_id = cp.id) AS comment_count
     FROM community_posts cp
     INNER JOIN users u ON u.id = cp.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     WHERE cp.id = ? ${statusCondition}
     LIMIT 1`,
    [postId]
  );

  if (!rows.length) return null;

  await attachPostRelations(connectionOrPool, rows);
  const post = rows[0];

  if (viewerUserId) {
    const [likeRows] = await connectionOrPool.query(
      'SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ? LIMIT 1',
      [postId, viewerUserId]
    );
    post.viewer_has_liked = likeRows.length > 0;
  } else {
    post.viewer_has_liked = false;
  }

  const [comments] = await connectionOrPool.query(
    `SELECT pc.id, pc.post_id, pc.user_id, pc.comment_text, pc.created_at,
            u.full_name AS author_name, up.avatar_url AS author_avatar
     FROM post_comments pc
     INNER JOIN users u ON u.id = pc.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     WHERE pc.post_id = ?
     ORDER BY pc.created_at ASC, pc.id ASC`,
    [postId]
  );
  post.comments = comments;
  return post;
}

/**
 * Get a single APPROVED community post by ID with images, districts, like count, and comments.
 */
async function getApprovedPostById(
  postId,
  connectionOrPool = pool,
  viewerUserId = null
) {
  return getPostByIdInternal(postId, true, connectionOrPool, viewerUserId);
}

/**
 * Validate that all district_ids exist in districts table.
 */
async function validateDistrictIds(connection, districtIds) {
  if (!districtIds || districtIds.length === 0) return;
  const [rows] = await connection.query(
    'SELECT id FROM districts WHERE id IN (?)',
    [districtIds]
  );
  if (rows.length !== districtIds.length) {
    const err = new Error('One or more district_ids do not exist');
    err.statusCode = 400;
    throw err;
  }
}

/**
 * Create a new community post (with optional images and district tags) inside a transaction.
 */
async function createPost(userId, { title, content, images = [], district_ids = [] }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await validateDistrictIds(connection, district_ids);

    const [result] = await connection.query(
      `INSERT INTO community_posts (user_id, title, content, moderation_status)
       VALUES (?, ?, ?, 'APPROVED')`,
      [userId, title, content]
    );
    const postId = result.insertId;

    for (const img of images) {
      await connection.query(
        `INSERT INTO post_images (post_id, image_url, caption)
         VALUES (?, ?, ?)`,
        [postId, img.image_url, img.caption || null]
      );
    }

    for (const districtId of district_ids) {
      await connection.query(
        `INSERT INTO post_districts (post_id, district_id)
         VALUES (?, ?)`,
        [postId, districtId]
      );
    }

    await connection.commit();
    return getPostByIdInternal(postId, false);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Update an existing post owned by userId.
 */
async function updatePost(postId, userId, { title, content, images, district_ids }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.query(
      'SELECT id, user_id, moderation_status FROM community_posts WHERE id = ? LIMIT 1',
      [postId]
    );
    if (!existing.length) {
      const err = new Error('Post not found');
      err.statusCode = 404;
      throw err;
    }
    if (Number(existing[0].user_id) !== Number(userId)) {
      const err = new Error('You do not have permission to edit this post');
      err.statusCode = 403;
      throw err;
    }
    if (existing[0].moderation_status === 'REJECTED') {
      const err = new Error('Rejected posts cannot be edited');
      err.statusCode = 403;
      throw err;
    }

    const fields = [];
    const values = [];
    if (title !== undefined) {
      fields.push('title = ?');
      values.push(title);
    }
    if (content !== undefined) {
      fields.push('content = ?');
      values.push(content);
    }

    if (fields.length > 0) {
      values.push(postId, userId);
      await connection.query(
        `UPDATE community_posts SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND user_id = ?`,
        values
      );
    }

    if (district_ids !== undefined) {
      await validateDistrictIds(connection, district_ids);
      await connection.query('DELETE FROM post_districts WHERE post_id = ?', [postId]);
      for (const districtId of district_ids) {
        await connection.query(
          'INSERT INTO post_districts (post_id, district_id) VALUES (?, ?)',
          [postId, districtId]
        );
      }
    }

    if (Array.isArray(images) && images.length > 0) {
      for (const img of images) {
        await connection.query(
          'INSERT INTO post_images (post_id, image_url, caption) VALUES (?, ?, ?)',
          [postId, img.image_url, img.caption || null]
        );
      }
    }

    await connection.commit();
    return getPostByIdInternal(postId, false);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Delete a post owned by userId. Child rows cascade via FK constraints.
 */
async function deletePost(postId, userId) {
  const [existing] = await pool.query(
    'SELECT id, user_id FROM community_posts WHERE id = ? LIMIT 1',
    [postId]
  );
  if (!existing.length) {
    const err = new Error('Post not found');
    err.statusCode = 404;
    throw err;
  }
  if (Number(existing[0].user_id) !== Number(userId)) {
    const err = new Error('You do not have permission to delete this post');
    err.statusCode = 403;
    throw err;
  }

  await pool.query('DELETE FROM community_posts WHERE id = ? AND user_id = ?', [postId, userId]);
  return true;
}

/**
 * Helper to ensure target post exists and is publicly visible (APPROVED).
 */
async function ensureApprovedPostExists(postId) {
  const [rows] = await pool.query(
    'SELECT id FROM community_posts WHERE id = ? AND moderation_status = "APPROVED" LIMIT 1',
    [postId]
  );
  if (!rows.length) {
    const err = new Error('Post not found');
    err.statusCode = 404;
    throw err;
  }
}

/**
 * List comments on an APPROVED post with pagination.
 */
async function listComments(postId, { limit = 20, offset = 0 } = {}) {
  await ensureApprovedPostExists(postId);

  const [countRows] = await pool.query(
    'SELECT COUNT(*) AS total FROM post_comments WHERE post_id = ?',
    [postId]
  );
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `SELECT pc.id, pc.post_id, pc.user_id, pc.comment_text, pc.created_at,
            u.full_name AS author_name, up.avatar_url AS author_avatar
     FROM post_comments pc
     INNER JOIN users u ON u.id = pc.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     WHERE pc.post_id = ?
     ORDER BY pc.created_at ASC, pc.id ASC
     LIMIT ? OFFSET ?`,
    [postId, Number(limit), Number(offset)]
  );

  return { comments: rows, total };
}

/**
 * Add a comment to an APPROVED post.
 */
async function createComment(postId, userId, commentText) {
  await ensureApprovedPostExists(postId);

  const [result] = await pool.query(
    'INSERT INTO post_comments (post_id, user_id, comment_text) VALUES (?, ?, ?)',
    [postId, userId, commentText]
  );

  const [rows] = await pool.query(
    `SELECT pc.id, pc.post_id, pc.user_id, pc.comment_text, pc.created_at,
            u.full_name AS author_name, up.avatar_url AS author_avatar
     FROM post_comments pc
     INNER JOIN users u ON u.id = pc.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     WHERE pc.id = ?
     LIMIT 1`,
    [result.insertId]
  );
  return rows[0];
}

/**
 * Delete a comment owned by userId on an APPROVED post.
 */
async function deleteComment(postId, commentId, userId) {
  await ensureApprovedPostExists(postId);

  const [existing] = await pool.query(
    'SELECT id, user_id FROM post_comments WHERE id = ? AND post_id = ? LIMIT 1',
    [commentId, postId]
  );
  if (!existing.length) {
    const err = new Error('Comment not found');
    err.statusCode = 404;
    throw err;
  }
  if (Number(existing[0].user_id) !== Number(userId)) {
    const err = new Error('You do not have permission to delete this comment');
    err.statusCode = 403;
    throw err;
  }

  await pool.query(
    'DELETE FROM post_comments WHERE id = ? AND post_id = ? AND user_id = ?',
    [commentId, postId, userId]
  );
  return true;
}

/**
 * Update a comment owned by userId on an APPROVED post.
 * Note: post_comments table has no updated_at column in the live schema.
 */
async function updateComment(postId, commentId, userId, commentText) {
  await ensureApprovedPostExists(postId);

  const [existing] = await pool.query(
    'SELECT id, user_id FROM post_comments WHERE id = ? AND post_id = ? LIMIT 1',
    [commentId, postId]
  );
  if (!existing.length) {
    const err = new Error('Comment not found');
    err.statusCode = 404;
    throw err;
  }
  if (Number(existing[0].user_id) !== Number(userId)) {
    const err = new Error('You do not have permission to edit this comment');
    err.statusCode = 403;
    throw err;
  }

  await pool.query(
    'UPDATE post_comments SET comment_text = ? WHERE id = ? AND post_id = ? AND user_id = ?',
    [commentText, commentId, postId, userId]
  );

  const [rows] = await pool.query(
    `SELECT pc.id, pc.post_id, pc.user_id, pc.comment_text, pc.created_at,
            u.full_name AS author_name, up.avatar_url AS author_avatar
     FROM post_comments pc
     INNER JOIN users u ON u.id = pc.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     WHERE pc.id = ?
     LIMIT 1`,
    [commentId]
  );
  return rows[0];
}

/**
 * Retrieve safe public author profile fields without exposing email, phone, DOB, or credentials.
 */
async function getPublicAuthorProfile(authorUserId) {
  const [rows] = await pool.query(
    `SELECT u.id,
            u.full_name,
            u.created_at,
            up.bio,
            up.avatar_url,
            d.name AS home_district_name,
            dv.name AS home_division_name,
            (SELECT g.id
             FROM guides g
             WHERE g.user_id = u.id AND g.is_verified = 1 AND g.is_active = 1
             LIMIT 1) AS verified_guide_id,
            (SELECT COUNT(*)
             FROM community_posts cp
             WHERE cp.user_id = u.id AND cp.moderation_status = 'APPROVED') AS approved_posts_count
     FROM users u
     LEFT JOIN user_profiles up ON up.user_id = u.id
     LEFT JOIN districts d ON d.id = up.home_district_id
     LEFT JOIN divisions dv ON dv.id = d.division_id
     WHERE u.id = ? AND u.account_status = 'ACTIVE'
     LIMIT 1`,
    [authorUserId]
  );

  if (!rows.length) return null;
  const row = rows[0];
  return {
    id: row.id,
    full_name: row.full_name,
    bio: row.bio ?? null,
    avatar_url: row.avatar_url ?? null,
    home_district_name: row.home_district_name ?? null,
    home_division_name: row.home_division_name ?? null,
    created_at: row.created_at,
    verified_guide_id: row.verified_guide_id ?? null,
    approved_posts_count: Number(row.approved_posts_count || 0),
  };
}

/**
 * Submit a moderation report on an APPROVED post or comment.
 * Prevents duplicate OPEN reports by the same reporter and self-reporting.
 */
async function createContentReport(reporterUserId, { target_type, target_id, reason }) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    if (target_type === 'POST') {
      const [postRows] = await connection.query(
        'SELECT id, user_id FROM community_posts WHERE id = ? AND moderation_status = "APPROVED" LIMIT 1',
        [target_id]
      );
      if (!postRows.length) {
        const err = new Error('Target post not found');
        err.statusCode = 404;
        throw err;
      }
      if (Number(postRows[0].user_id) === Number(reporterUserId)) {
        const err = new Error('You cannot report your own post');
        err.statusCode = 400;
        throw err;
      }
    } else {
      const [commentRows] = await connection.query(
        `SELECT pc.id, pc.user_id
         FROM post_comments pc
         INNER JOIN community_posts cp ON cp.id = pc.post_id
         WHERE pc.id = ? AND cp.moderation_status = 'APPROVED'
         LIMIT 1`,
        [target_id]
      );
      if (!commentRows.length) {
        const err = new Error('Target comment not found');
        err.statusCode = 404;
        throw err;
      }
      if (Number(commentRows[0].user_id) === Number(reporterUserId)) {
        const err = new Error('You cannot report your own comment');
        err.statusCode = 400;
        throw err;
      }
    }

    const [dupRows] = await connection.query(
      `SELECT id
       FROM reports
       WHERE reporter_user_id = ? AND target_type = ? AND target_id = ? AND status = 'OPEN'
       FOR UPDATE`,
      [reporterUserId, target_type, target_id]
    );
    if (dupRows.length > 0) {
      const err = new Error('You already have an open report for this content');
      err.statusCode = 409;
      throw err;
    }

    const [insertRes] = await connection.query(
      `INSERT INTO reports (reporter_user_id, target_type, target_id, reason, status)
       VALUES (?, ?, ?, ?, 'OPEN')`,
      [reporterUserId, target_type, target_id, reason]
    );

    const [createdRows] = await connection.query(
      `SELECT id, target_type, target_id, reason, status, created_at
       FROM reports
       WHERE id = ?
       LIMIT 1`,
      [insertRes.insertId]
    );

    await connection.commit();
    return createdRows[0];
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Idempotently like an APPROVED post (unique uq_post_likes_pair prevents duplicates).
 */
async function likePost(postId, userId) {
  await ensureApprovedPostExists(postId);

  await pool.query(
    'INSERT IGNORE INTO post_likes (post_id, user_id) VALUES (?, ?)',
    [postId, userId]
  );

  const [countRows] = await pool.query(
    'SELECT COUNT(*) AS like_count FROM post_likes WHERE post_id = ?',
    [postId]
  );
  return {
    post_id: postId,
    liked: true,
    like_count: Number(countRows[0]?.like_count || 0),
  };
}

/**
 * Idempotently unlike an APPROVED post for the authenticated user.
 */
async function unlikePost(postId, userId) {
  await ensureApprovedPostExists(postId);

  await pool.query(
    'DELETE FROM post_likes WHERE post_id = ? AND user_id = ?',
    [postId, userId]
  );

  const [countRows] = await pool.query(
    'SELECT COUNT(*) AS like_count FROM post_likes WHERE post_id = ?',
    [postId]
  );
  return {
    post_id: postId,
    liked: false,
    like_count: Number(countRows[0]?.like_count || 0),
  };
}

module.exports = {
  listApprovedPosts,
  getApprovedPostById,
  createPost,
  updatePost,
  deletePost,
  listComments,
  createComment,
  updateComment,
  deleteComment,
  getPublicAuthorProfile,
  createContentReport,
  likePost,
  unlikePost,
  SORT_OPTIONS,
};
