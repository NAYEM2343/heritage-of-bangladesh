import { apiRequest, clearCsrfToken } from './api.js';

export async function fetchCurrentUser({ signal } = {}) {
  const payload = await apiRequest('/api/auth/me', {
    method: 'GET',
    signal,
  });
  return payload?.user || null;
}

export async function loginUser({ email, password }, { signal } = {}) {
  const payload = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    signal,
  });
  return payload;
}

export async function registerUser(
  { full_name, email, phone, password },
  { signal } = {}
) {
  const body = { full_name, email, password };
  if (phone && phone.trim()) {
    body.phone = phone.trim();
  }
  const payload = await apiRequest('/api/auth/register', {
    method: 'POST',
    body,
    signal,
  });
  return payload;
}

export async function logoutUser() {
  try {
    return await apiRequest('/api/auth/logout', {
      method: 'POST',
    });
  } finally {
    clearCsrfToken();
  }
}
