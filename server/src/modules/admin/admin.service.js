const pool = require('../../config/db');

const VALID_MODERATION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];

const POST_SORT_OPTIONS = {
  newest: 'cp.created_at DESC, cp.id DESC',
  oldest: 'cp.created_at ASC, cp.id ASC',
};

function normalizeModerationStatus(status) {
  if (typeof status !== 'string') return null;
  const upper = status.trim().toUpperCase();
  return VALID_MODERATION_STATUSES.includes(upper) ? upper : null;
}

/**
 * Lightweight platform overview counts for admin dashboard.
 */
async function getPlatformOverview() {
  const [userRows] = await pool.query('SELECT COUNT(*) AS total FROM users');
  const [districtRows] = await pool.query('SELECT COUNT(*) AS total FROM districts');

  const [heritageRows] = await pool.query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(status = 'Published'), 0) AS published_count,
            COALESCE(SUM(status = 'Draft'), 0) AS draft_count,
            COALESCE(SUM(status = 'Archived'), 0) AS archived_count
     FROM heritage_records`
  );

  const [postRows] = await pool.query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(moderation_status = 'APPROVED'), 0) AS approved_count,
            COALESCE(SUM(moderation_status = 'PENDING'), 0) AS pending_count,
            COALESCE(SUM(moderation_status = 'REJECTED'), 0) AS rejected_count
     FROM community_posts`
  );

  const [sellerRows] = await pool.query(
    `SELECT COUNT(*) AS total_sellers,
            COALESCE(SUM(is_approved = 1), 0) AS approved_sellers_count
     FROM sellers`
  );

  const [sellerVerifRows] = await pool.query(
    `SELECT COALESCE(SUM(status = 'PENDING'), 0) AS pending_count
     FROM seller_verification`
  );

  const [orderRows] = await pool.query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(order_status = 'PENDING'), 0) AS pending_count
     FROM orders`
  );

  return {
    users_count: Number(userRows[0].total),
    districts_count: Number(districtRows[0].total),
    heritage_records_count: Number(heritageRows[0].total),
    published_heritage_count: Number(heritageRows[0].published_count),
    draft_heritage_count: Number(heritageRows[0].draft_count),
    archived_heritage_count: Number(heritageRows[0].archived_count),
    community_posts_count: Number(postRows[0].total),
    approved_community_posts_count: Number(postRows[0].approved_count),
    pending_community_posts_count: Number(postRows[0].pending_count),
    rejected_community_posts_count: Number(postRows[0].rejected_count),
    approved_sellers_count: Number(sellerRows[0].approved_sellers_count),
    pending_seller_applications_count: Number(sellerVerifRows[0].pending_count),
    orders_count: Number(orderRows[0].total),
    pending_orders_count: Number(orderRows[0].pending_count),
  };
}

/**
 * Helper to attach post_images and post_districts to post rows.
 */
async function attachPostRelations(posts) {
  if (!posts.length) return posts;
  const postIds = posts.map((p) => p.id);

  const [imageRows] = await pool.query(
    'SELECT id, post_id, image_url, caption FROM post_images WHERE post_id IN (?) ORDER BY id ASC',
    [postIds]
  );
  const [districtRows] = await pool.query(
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
    imagesByPost.get(img.post_id).push({ id: img.id, image_url: img.image_url, caption: img.caption });
  }

  const districtsByPost = new Map();
  for (const dist of districtRows) {
    if (!districtsByPost.has(dist.post_id)) districtsByPost.set(dist.post_id, []);
    districtsByPost.get(dist.post_id).push({ id: dist.id, name: dist.name, slug: dist.slug });
  }

  for (const post of posts) {
    post.images = imagesByPost.get(post.id) || [];
    post.districts = districtsByPost.get(post.id) || [];
  }
  return posts;
}

/**
 * List community posts across all moderation statuses for ADMIN review.
 */
async function listCommunityPosts({ moderation_status, user_id, district_id, q, sort = 'newest', limit = 20, offset = 0 }) {
  const orderBy = POST_SORT_OPTIONS[sort] || POST_SORT_OPTIONS.newest;
  const where = [];
  const params = [];

  if (moderation_status) {
    where.push('cp.moderation_status = ?');
    params.push(moderation_status);
  }
  if (user_id) {
    where.push('cp.user_id = ?');
    params.push(user_id);
  }
  if (district_id) {
    where.push('EXISTS (SELECT 1 FROM post_districts pd WHERE pd.post_id = cp.id AND pd.district_id = ?)');
    params.push(district_id);
  }
  if (q) {
    const pattern = `%${q}%`;
    where.push('(cp.title LIKE ? OR cp.content LIKE ?)');
    params.push(pattern, pattern);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM community_posts cp ${whereClause}`,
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

  await attachPostRelations(rows);
  return { posts: rows, total };
}

/**
 * Get any community post by ID regardless of moderation_status (ADMIN only).
 */
async function getCommunityPostById(postId) {
  const [rows] = await pool.query(
    `SELECT cp.id, cp.user_id, cp.title, cp.content, cp.moderation_status, cp.created_at, cp.updated_at,
            u.full_name AS author_name, up.avatar_url AS author_avatar,
            (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = cp.id) AS like_count,
            (SELECT COUNT(*) FROM post_comments pc WHERE pc.post_id = cp.id) AS comment_count
     FROM community_posts cp
     INNER JOIN users u ON u.id = cp.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     WHERE cp.id = ?
     LIMIT 1`,
    [postId]
  );

  if (!rows.length) return null;

  await attachPostRelations(rows);
  const post = rows[0];

  const [comments] = await pool.query(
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
 * Moderate a community post by updating moderation_status (preserving user_id ownership).
 */
async function moderateCommunityPost(postId, status) {
  const normalizedStatus = normalizeModerationStatus(status);
  if (!normalizedStatus) {
    const err = new Error(`Invalid moderation_status; allowed: ${VALID_MODERATION_STATUSES.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }

  const [existing] = await pool.query(
    'SELECT id FROM community_posts WHERE id = ? LIMIT 1',
    [postId]
  );
  if (!existing.length) {
    const err = new Error('Post not found');
    err.statusCode = 404;
    throw err;
  }

  await pool.query(
    'UPDATE community_posts SET moderation_status = ?, updated_at = NOW() WHERE id = ?',
    [normalizedStatus, postId]
  );

  return getCommunityPostById(postId);
}

module.exports = {
  getPlatformOverview,
  listCommunityPosts,
  getCommunityPostById,
  moderateCommunityPost,
  normalizeModerationStatus,
  VALID_MODERATION_STATUSES,
  POST_SORT_OPTIONS,
};
