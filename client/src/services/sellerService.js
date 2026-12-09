import { apiRequest } from './api.js';

export async function fetchMySellerApplication({ signal } = {}) {
  const payload = await apiRequest('/api/sellers/me/application', {
    method: 'GET',
    signal,
  });
  return payload?.data || null;
}

export async function submitSellerApplication(
  { shop_name, origin_district_id, description, business_registration_ref, notes },
  { signal } = {}
) {
  const body = {
    shop_name,
    origin_district_id: Number(origin_district_id),
    business_registration_ref,
  };
  if (description && description.trim()) {
    body.description = description.trim();
  }
  if (notes && notes.trim()) {
    body.notes = notes.trim();
  }

  const payload = await apiRequest('/api/sellers/apply', {
    method: 'POST',
    body,
    signal,
  });
  return payload?.data || null;
}

export async function fetchDistrictOptions({ signal } = {}) {
  const payload = await apiRequest('/api/districts?limit=100', {
    method: 'GET',
    signal,
  });
  const rows = Array.isArray(payload?.data) ? payload.data : [];
  return rows
    .filter((d) => d && d.id != null && d.name)
    .map((d) => ({
      id: Number(d.id),
      name: d.name,
      divisionName: d.division_name || null,
    }));
}
