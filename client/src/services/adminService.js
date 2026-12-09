import { apiRequest } from './api.js';

export async function fetchAdminOverview({ signal } = {}) {
  const payload = await apiRequest('/api/admin/overview', {
    method: 'GET',
    signal,
  });
  return payload?.data || null;
}
