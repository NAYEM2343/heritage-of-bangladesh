async function requestEndpoint(url, label, validateData, { signal } = {}) {
  const response = await fetch(url, { signal });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    const error = new Error(
      payload?.message || `Failed to load ${label} (HTTP ${response.status})`
    );
    error.status = response.status;
    throw error;
  }

  if (!validateData(payload?.data)) {
    throw new Error(`Unexpected response format from ${label} API`);
  }

  return payload;
}

/**
 * Validate and parse a positive integer heritage record ID.
 *
 * @param {string | number | undefined | null} value
 * @returns {number | null}
 */
export function parsePositiveHeritageId(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const trimmed = String(value).trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Fetch published heritage records from the public GET /api/heritage endpoint.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ records: Array<object>, pagination: object | null }>}
 */
export async function fetchPublicHeritageRecords({ signal } = {}) {
  const payload = await requestEndpoint(
    '/api/heritage',
    'heritage records',
    Array.isArray,
    { signal }
  );

  return {
    records: payload.data,
    pagination: payload.pagination ?? null,
  };
}

/**
 * Fetch a single published heritage record from GET /api/heritage/:id.
 *
 * @param {string | number} id
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<object>}
 */
export async function fetchPublicHeritageRecordById(id, { signal } = {}) {
  const validId = parsePositiveHeritageId(id);
  if (!validId) {
    const error = new Error('Invalid heritage record ID');
    error.status = 400;
    throw error;
  }

  const payload = await requestEndpoint(
    `/api/heritage/${validId}`,
    'heritage record',
    (data) => Boolean(data && typeof data === 'object' && !Array.isArray(data)),
    { signal }
  );

  return payload.data;
}

/**
 * Fetch heritage categories from GET /api/heritage/categories.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<Array<object>>}
 */
export async function fetchHeritageCategories({ signal } = {}) {
  const payload = await requestEndpoint(
    '/api/heritage/categories',
    'heritage categories',
    Array.isArray,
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
  const payload = await requestEndpoint(
    '/api/divisions',
    'divisions',
    Array.isArray,
    { signal }
  );
  return payload.data;
}
