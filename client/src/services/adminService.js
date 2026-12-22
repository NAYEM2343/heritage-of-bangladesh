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
  const payload = await apiRequest(`/api/heritage/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    signal,
  });
  return payload;
}
