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
