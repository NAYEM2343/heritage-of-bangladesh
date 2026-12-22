import { apiRequest } from './api.js';

export async function fetchVisitedDistricts({ signal } = {}) {
  const payload = await apiRequest('/api/visited', {
    method: 'GET',
    signal,
  });
  return {
    visited: Array.isArray(payload?.data) ? payload.data : [],
    summary: payload?.summary || {
      visited_count: 0,
      total_districts: 64,
      completion_percentage: 0,
    },
  };
}

export async function addVisitedDistrict(
  { district_id, visited_date, note },
  { signal } = {}
) {
  const body = { district_id: Number(district_id) };
  if (visited_date !== undefined && visited_date !== null && String(visited_date).trim() !== '') {
    body.visited_date = String(visited_date).trim();
  }
  if (note !== undefined && note !== null && String(note).trim() !== '') {
    body.note = String(note).trim();
  }

  const payload = await apiRequest('/api/visited', {
    method: 'POST',
    body,
    signal,
  });
  return payload?.data || null;
}

export async function removeVisitedDistrict(districtId, { signal } = {}) {
  const payload = await apiRequest(
    `/api/visited/${encodeURIComponent(districtId)}`,
    {
      method: 'DELETE',
      signal,
    }
  );
  return payload;
}
