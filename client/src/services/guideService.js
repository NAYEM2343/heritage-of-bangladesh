import { apiRequest } from './api.js';

export const GUIDE_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Guides' },
  { value: 'rate_asc', label: 'Daily Rate: Low to High' },
  { value: 'rate_desc', label: 'Daily Rate: High to Low' },
  { value: 'experience_desc', label: 'Most Experienced' },
];

export async function fetchDivisionsOptions({ signal } = {}) {
  const payload = await apiRequest('/api/divisions', {
    method: 'GET',
    signal,
  });
  const rows = Array.isArray(payload?.data) ? payload.data : [];
  return rows
    .filter((d) => d && d.id != null && d.name)
    .map((d) => ({ id: Number(d.id), name: d.name, slug: d.slug || '' }));
}

export async function fetchGuides({
  district_id,
  division_id,
  language,
  max_rate,
  q,
  sort = 'newest',
  limit = 12,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (district_id) params.set('district_id', String(district_id));
  if (division_id) params.set('division_id', String(division_id));
  if (typeof language === 'string' && language.trim()) {
    params.set('language', language.trim());
  }
  if (
    max_rate !== undefined &&
    max_rate !== null &&
    String(max_rate).trim() !== ''
  ) {
    params.set('max_rate', String(max_rate).trim());
  }
  if (typeof q === 'string' && q.trim()) {
    params.set('q', q.trim());
  }
  if (sort) params.set('sort', sort);
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await apiRequest(`/api/guides?${params.toString()}`, {
    method: 'GET',
    signal,
  });

  return {
    guides: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function fetchGuideById(id, { signal } = {}) {
  const payload = await apiRequest(`/api/guides/${encodeURIComponent(id)}`, {
    method: 'GET',
    signal,
  });
  return payload?.data || null;
}

export async function fetchMyGuideApplication({ signal } = {}) {
  const payload = await apiRequest('/api/guides/me/application', {
    method: 'GET',
    signal,
  });
  return payload?.data || null;
}

export async function submitGuideApplication(data) {
  const payload = await apiRequest('/api/guides/apply', {
    method: 'POST',
    body: data,
  });
  return payload?.data || null;
}

export async function fetchMyGuideProfile({ signal } = {}) {
  const payload = await apiRequest('/api/guides/me/profile', {
    method: 'GET',
    signal,
  });
  return payload?.data || null;
}

export async function updateMyGuideProfile(data) {
  const payload = await apiRequest('/api/guides/me/profile', {
    method: 'PUT',
    body: data,
  });
  return payload?.data || null;
}

export async function createGuideBooking(guideId, data) {
  const payload = await apiRequest(`/api/guides/${encodeURIComponent(guideId)}/bookings`, {
    method: 'POST',
    body: data,
  });
  return payload?.data || null;
}

export async function fetchMyGuideBookings({ signal } = {}) {
  const payload = await apiRequest('/api/guides/me/bookings', {
    method: 'GET',
    signal,
  });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function cancelMyGuideBooking(bookingId) {
  const payload = await apiRequest(
    `/api/guides/me/bookings/${encodeURIComponent(bookingId)}/cancel`,
    { method: 'PATCH' }
  );
  return payload?.data || null;
}

export async function fetchIncomingGuideInquiries({ signal } = {}) {
  const payload = await apiRequest('/api/guides/me/inquiries', {
    method: 'GET',
    signal,
  });
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function updateGuideInquiryStatus(bookingId, status) {
  const payload = await apiRequest(
    `/api/guides/me/inquiries/${encodeURIComponent(bookingId)}/status`,
    {
      method: 'PATCH',
      body: { status },
    }
  );
  return payload?.data || null;
}
