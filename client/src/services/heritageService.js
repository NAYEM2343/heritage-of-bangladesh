async function requestListEndpoint(url, label, { signal } = {}) {
  const response = await fetch(url, { signal });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    const message =
      payload?.message || `Failed to load ${label} (HTTP ${response.status})`;
    throw new Error(message);
  }

  if (!Array.isArray(payload?.data)) {
    throw new Error(`Unexpected response format from ${label} API`);
  }

  return payload;
}

/**
 * Fetch published heritage records from the public GET /api/heritage endpoint.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ records: Array<object>, pagination: object | null }>}
 */
export async function fetchPublicHeritageRecords({ signal } = {}) {
  const payload = await requestListEndpoint(
    '/api/heritage',
    'heritage records',
    { signal }
  );

  return {
    records: payload.data,
    pagination: payload.pagination ?? null,
  };
}

/**
 * Fetch heritage categories from GET /api/heritage/categories.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<Array<object>>}
 */
export async function fetchHeritageCategories({ signal } = {}) {
  const payload = await requestListEndpoint(
    '/api/heritage/categories',
    'heritage categories',
    { signal }
  );
  return payload.data;
}

/**
 * Fetch administrative divisions from GET /api/divisions.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<Array<object>>}
 */
export async function fetchDivisions({ signal } = {}) {
  const payload = await requestListEndpoint('/api/divisions', 'divisions', {
    signal,
  });
  return payload.data;
}
