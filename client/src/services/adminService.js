import { apiRequest } from './api.js';

export async function fetchAdminOverview({ signal } = {}) {
  const payload = await apiRequest('/api/admin/overview', {
    method: 'GET',
    signal,
  });
  return payload?.data || null;
}

export async function fetchAdminSellerApplications({
  status = 'PENDING',
  q = '',
  limit = 20,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (q && q.trim()) params.set('q', q.trim());
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await apiRequest(
    `/api/admin/sellers/applications?${params.toString()}`,
    {
      method: 'GET',
      signal,
    }
  );

  return {
    applications: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function fetchAdminSellerApplicationById(id, { signal } = {}) {
  const payload = await apiRequest(
    `/api/admin/sellers/applications/${encodeURIComponent(id)}`,
    {
      method: 'GET',
      signal,
    }
  );
  return payload?.data || null;
}

export async function reviewAdminSellerApplication(
  id,
  { decision, notes },
  { signal } = {}
) {
  const body = { decision };
  if (notes && notes.trim()) {
    body.notes = notes.trim();
  }

  const payload = await apiRequest(
    `/api/admin/sellers/applications/${encodeURIComponent(id)}/review`,
    {
      method: 'PATCH',
      body,
      signal,
    }
  );
  return payload;
}

export async function fetchAdminOrders({
  order_status,
  seller_id,
  q = '',
  limit = 10,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (order_status && order_status !== 'ALL') {
    params.set('order_status', order_status);
  }
  if (
    seller_id !== undefined &&
    seller_id !== null &&
    String(seller_id).trim() !== ''
  ) {
    params.set('seller_id', String(seller_id).trim());
  }
  if (typeof q === 'string' && q.trim()) {
    params.set('q', q.trim());
  }
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await apiRequest(`/api/admin/orders?${params.toString()}`, {
    method: 'GET',
    signal,
  });

  return {
    orders: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function fetchAdminOrderById(orderId, { signal } = {}) {
  const payload = await apiRequest(
    `/api/admin/orders/${encodeURIComponent(orderId)}`,
    {
      method: 'GET',
      signal,
    }
  );
  return payload?.data || null;
}

export async function updateAdminOrderStatus(orderId, status) {
  const payload = await apiRequest(
    `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      body: { status },
    }
  );
  return payload?.data || null;
}

export async function fetchAdminGuideApplications({
  status = 'PENDING',
  q = '',
  limit = 20,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (q && q.trim()) params.set('q', q.trim());
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await apiRequest(
    `/api/admin/guides/applications?${params.toString()}`,
    {
      method: 'GET',
      signal,
    }
  );

  return {
    applications: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function reviewAdminGuideApplication(
  id,
  { decision, notes },
  { signal } = {}
) {
  const body = { decision };
  if (notes && notes.trim()) {
    body.notes = notes.trim();
  }

  const payload = await apiRequest(
    `/api/admin/guides/applications/${encodeURIComponent(id)}/review`,
    {
      method: 'PATCH',
      body,
      signal,
    }
  );
  return payload;
}

export async function fetchAdminCommunityPosts({
  moderation_status = 'ALL',
  q = '',
  sort = 'newest',
  limit = 20,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (moderation_status && moderation_status !== 'ALL') {
    params.set('moderation_status', moderation_status);
  }
  if (q && q.trim()) params.set('q', q.trim());
  if (sort) params.set('sort', sort);
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await apiRequest(
    `/api/admin/community/posts?${params.toString()}`,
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

export async function moderateAdminCommunityPost(postId, moderation_status) {
  const payload = await apiRequest(
    `/api/admin/community/posts/${encodeURIComponent(postId)}/moderate`,
    {
      method: 'PATCH',
      body: { moderation_status },
    }
  );
  return payload?.data || null;
}

export async function fetchAdminCommunityReports({
  status = 'OPEN',
  target_type = 'ALL',
  limit = 20,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (target_type && target_type !== 'ALL') {
    params.set('target_type', target_type);
  }
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await apiRequest(
    `/api/admin/community/reports?${params.toString()}`,
    {
      method: 'GET',
      signal,
    }
  );

  return {
    reports: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function reviewAdminCommunityReport(
  reportId,
  { decision, remove_target = false }
) {
  const payload = await apiRequest(
    `/api/admin/community/reports/${encodeURIComponent(reportId)}/review`,
    {
      method: 'PATCH',
      body: { decision, remove_target: Boolean(remove_target) },
    }
  );
  return payload?.data || null;
}

export async function fetchAdminHeritageRecords({
  status,
  category_id,
  division_id,
  district_id,
  q = '',
  sort = 'newest',
  limit = 15,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (status && status !== 'All') params.set('status', status);
  if (category_id !== undefined && category_id !== null && String(category_id).trim() !== '') {
    params.set('category_id', String(category_id).trim());
  }
  if (division_id !== undefined && division_id !== null && String(division_id).trim() !== '') {
    params.set('division_id', String(division_id).trim());
  }
  if (district_id !== undefined && district_id !== null && String(district_id).trim() !== '') {
    params.set('district_id', String(district_id).trim());
  }
  if (typeof q === 'string' && q.trim()) params.set('q', q.trim());
  if (sort) params.set('sort', sort);
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await apiRequest(`/api/admin/heritage?${params.toString()}`, {
    method: 'GET',
    signal,
  });

  return {
    records: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function fetchAdminHeritageRecordById(id, { signal } = {}) {
  const payload = await apiRequest(
    `/api/admin/heritage/${encodeURIComponent(id)}`,
    {
      method: 'GET',
      signal,
    }
  );
  return payload?.data || null;
}

export async function createAdminHeritageRecord({ data, images }, { signal } = {}) {
  const body = { data };
  if (Array.isArray(images) && images.length > 0) {
    body.images = images;
  }
  const payload = await apiRequest('/api/admin/heritage', {
    method: 'POST',
    body,
    signal,
  });
  return payload?.data || null;
}

export async function updateAdminHeritageRecord(id, { data, images }, { signal } = {}) {
  const body = { data };
  if (Array.isArray(images) && images.length > 0) {
    body.images = images;
  }
  const payload = await apiRequest(
    `/api/admin/heritage/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body,
      signal,
    }
  );
  return payload?.data || null;
}

export async function updateAdminHeritageStatus(id, status, { signal } = {}) {
  const payload = await apiRequest(
    `/api/admin/heritage/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: { status },
      signal,
    }
  );
  return payload?.data || null;
}

export async function deleteAdminHeritageRecord(id, { signal } = {}) {
  const payload = await apiRequest(`/api/admin/heritage/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    signal,
  });
  return payload;
}

export async function fetchAdminUsers({
  q = '',
  role = 'ALL',
  account_status = 'ALL',
  limit = 20,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (q && q.trim()) params.set('q', q.trim());
  if (role && role !== 'ALL') params.set('role', role);
  if (account_status && account_status !== 'ALL') params.set('account_status', account_status);
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  const payload = await apiRequest(`/api/admin/users?${params.toString()}`, { method: 'GET', signal });
  return {
    users: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function fetchAdminRoles({ signal } = {}) {
  const payload = await apiRequest('/api/admin/users/roles', { method: 'GET', signal });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function updateAdminUserStatus(id, account_status) {
  const payload = await apiRequest(`/api/admin/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { account_status },
  });
  return payload?.data || null;
}

export async function updateAdminUserRoles(id, roles) {
  const payload = await apiRequest(`/api/admin/users/${encodeURIComponent(id)}/roles`, {
    method: 'PATCH',
    body: { roles },
  });
  return payload?.data || null;
}

export async function fetchAdminDestinations({
  q = '',
  division_id,
  district_id,
  category_id,
  is_published,
  limit = 15,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (q && q.trim()) params.set('q', q.trim());
  if (division_id) params.set('division_id', String(division_id));
  if (district_id) params.set('district_id', String(district_id));
  if (category_id) params.set('category_id', String(category_id));
  if (is_published !== undefined && is_published !== 'ALL') params.set('is_published', String(is_published));
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  const payload = await apiRequest(`/api/admin/destinations?${params.toString()}`, { method: 'GET', signal });
  return {
    destinations: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function fetchAdminDestinationById(id, { signal } = {}) {
  const payload = await apiRequest(`/api/admin/destinations/${encodeURIComponent(id)}`, { method: 'GET', signal });
  return payload?.data || null;
}

export async function createAdminDestination(body) {
  const payload = await apiRequest('/api/admin/destinations', { method: 'POST', body });
  return payload?.data || null;
}

export async function updateAdminDestination(id, body) {
  const payload = await apiRequest(`/api/admin/destinations/${encodeURIComponent(id)}`, { method: 'PUT', body });
  return payload?.data || null;
}

export async function toggleAdminDestinationPublish(id, is_published) {
  const payload = await apiRequest(`/api/admin/destinations/${encodeURIComponent(id)}/publish`, {
    method: 'PATCH',
    body: { is_published: Boolean(is_published) },
  });
  return payload?.data || null;
}

export async function deleteAdminDestination(id) {
  return apiRequest(`/api/admin/destinations/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchAdminProducts({
  q = '',
  category_id,
  seller_id,
  is_published,
  limit = 15,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (q && q.trim()) params.set('q', q.trim());
  if (category_id) params.set('category_id', String(category_id));
  if (seller_id) params.set('seller_id', String(seller_id));
  if (is_published !== undefined && is_published !== 'ALL') params.set('is_published', String(is_published));
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  const payload = await apiRequest(`/api/admin/products?${params.toString()}`, { method: 'GET', signal });
  return {
    products: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function toggleAdminProductPublish(id, is_published) {
  const payload = await apiRequest(`/api/admin/products/${encodeURIComponent(id)}/publish`, {
    method: 'PATCH',
    body: { is_published: Boolean(is_published) },
  });
  return payload?.data || null;
}

export async function deleteAdminProduct(id) {
  return apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchAdminSellersSummary({ signal } = {}) {
  const payload = await apiRequest('/api/admin/sellers/list', { method: 'GET', signal });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function toggleAdminSellerActive(sellerId, is_active) {
  const payload = await apiRequest(`/api/admin/sellers/${encodeURIComponent(sellerId)}/active`, {
    method: 'PATCH',
    body: { is_active: Boolean(is_active) },
  });
  return payload?.data || null;
}

export async function fetchAdminGuideApplicationById(id, { signal } = {}) {
  const payload = await apiRequest(`/api/admin/guides/applications/${encodeURIComponent(id)}`, {
    method: 'GET',
    signal,
  });
  return payload?.data || null;
}

export async function fetchAdminGuideDirectory({
  q = '',
  division_id,
  district_id,
  is_active,
  limit = 15,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (q && q.trim()) params.set('q', q.trim());
  if (division_id) params.set('division_id', String(division_id));
  if (district_id) params.set('district_id', String(district_id));
  if (is_active !== undefined && is_active !== 'ALL') params.set('is_active', String(is_active));
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  const payload = await apiRequest(`/api/admin/guides/directory?${params.toString()}`, { method: 'GET', signal });
  return {
    guides: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function toggleAdminGuideActive(guideId, is_active) {
  const payload = await apiRequest(`/api/admin/guides/${encodeURIComponent(guideId)}/active`, {
    method: 'PATCH',
    body: { is_active: Boolean(is_active) },
  });
  return payload?.data || null;
}

export async function fetchAdminGuideBookings({
  status = 'ALL',
  limit = 15,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (status && status !== 'ALL') params.set('status', status);
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  const payload = await apiRequest(`/api/admin/guides/bookings?${params.toString()}`, { method: 'GET', signal });
  return {
    bookings: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function fetchAdminCommunityPostById(postId, { signal } = {}) {
  const payload = await apiRequest(`/api/admin/community/posts/${encodeURIComponent(postId)}`, {
    method: 'GET',
    signal,
  });
  return payload?.data || null;
}
