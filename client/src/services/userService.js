import { apiRequest } from './api.js';

export async function fetchUserProfile({ signal } = {}) {
  const payload = await apiRequest('/api/users/profile', {
    method: 'GET',
    signal,
  });
  return payload?.user || null;
}

export async function updateUserProfile(profileData, { signal } = {}) {
  const body = {};
  const allowedKeys = [
    'full_name',
    'phone',
    'bio',
    'home_district_id',
    'date_of_birth',
  ];

  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(profileData, key) && profileData[key] !== undefined) {
      body[key] = profileData[key];
    }
  }

  const payload = await apiRequest('/api/users/profile', {
    method: 'PUT',
    body,
    signal,
  });
  return payload?.user || null;
}

export async function uploadUserAvatar(file, { signal } = {}) {
  const formData = new FormData();
  formData.append('avatar', file);

  const payload = await apiRequest('/api/users/profile/avatar', {
    method: 'POST',
    body: formData,
    signal,
  });
  return payload;
}
