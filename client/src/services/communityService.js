import { apiRequest } from './api.js';

export const COMMUNITY_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Discussions' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'most_liked', label: 'Most Liked' },
];

export async function fetchCommunityPosts({
  district_id,
  user_id,
  q = '',
  sort = 'newest',
  limit = 10,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (district_id) params.set('district_id', String(district_id));
  if (user_id) params.set('user_id', String(user_id));
  if (typeof q === 'string' && q.trim()) params.set('q', q.trim());
  if (sort) params.set('sort', sort);
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await apiRequest(
    `/api/community/posts?${params.toString()}`,
    {
      method: 'GET',
      signal,
    }
  );

  return {
    posts: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function fetchCommunityPostById(postId, { signal } = {}) {
  const payload = await apiRequest(
    `/api/community/posts/${encodeURIComponent(postId)}`,
    {
      method: 'GET',
      signal,
    }
  );
  return payload?.data || null;
}

export async function createCommunityPost({ title, content, district_ids = [] }) {
  const payload = await apiRequest('/api/community/posts', {
    method: 'POST',
    body: { title, content, district_ids },
  });
  return payload?.data || null;
}

export async function updateCommunityPost(
  postId,
  { title, content, district_ids }
) {
  const payload = await apiRequest(
    `/api/community/posts/${encodeURIComponent(postId)}`,
    {
      method: 'PUT',
      body: { title, content, district_ids },
    }
  );
  return payload?.data || null;
}

export async function deleteCommunityPost(postId) {
  const payload = await apiRequest(
    `/api/community/posts/${encodeURIComponent(postId)}`,
    {
      method: 'DELETE',
    }
  );
  return payload;
}

export async function addPostComment(postId, comment_text) {
  const payload = await apiRequest(
    `/api/community/posts/${encodeURIComponent(postId)}/comments`,
    {
      method: 'POST',
      body: { comment_text },
    }
  );
  return payload?.data || null;
}

export async function updatePostComment(postId, commentId, comment_text) {
  const payload = await apiRequest(
    `/api/community/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'PUT',
      body: { comment_text },
    }
  );
  return payload?.data || null;
}

export async function deletePostComment(postId, commentId) {
  const payload = await apiRequest(
    `/api/community/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'DELETE',
    }
  );
  return payload;
}

export async function likeCommunityPost(postId) {
  const payload = await apiRequest(
    `/api/community/posts/${encodeURIComponent(postId)}/like`,
    {
      method: 'POST',
    }
  );
  return payload?.data || null;
}

export async function unlikeCommunityPost(postId) {
  const payload = await apiRequest(
    `/api/community/posts/${encodeURIComponent(postId)}/like`,
    {
      method: 'DELETE',
    }
  );
  return payload?.data || null;
}

export async function fetchPublicAuthorProfile(authorId, { signal } = {}) {
  const payload = await apiRequest(
    `/api/community/authors/${encodeURIComponent(authorId)}`,
    {
      method: 'GET',
      signal,
    }
  );
  return payload?.data || null;
}

export async function submitContentReport({ target_type, target_id, reason }) {
  const payload = await apiRequest('/api/community/reports', {
    method: 'POST',
    body: {
      target_type,
      target_id: Number(target_id),
      reason,
    },
  });
  return payload?.data || null;
}
