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

const toNumberOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const toTextOrNull = (value) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

function normalizeDistrict(raw) {
  const id = toNumberOrNull(raw?.id);
  const name = toTextOrNull(raw?.name);
  if (id === null || !name) return null;
  return {
    id,
    divisionId: toNumberOrNull(raw.division_id),
    name,
    slug: toTextOrNull(raw.slug),
    overview: toTextOrNull(raw.overview),
    latitude: toNumberOrNull(raw.latitude),
    longitude: toNumberOrNull(raw.longitude),
    divisionName: toTextOrNull(raw.division_name),
    divisionSlug: toTextOrNull(raw.division_slug),
    heritageCount: toNumberOrNull(raw.heritage_count) ?? 0,
  };
}

function normalizeDivision(raw) {
  const id = toNumberOrNull(raw?.id);
  const name = toTextOrNull(raw?.name);
  if (id === null || !name) return null;
  return {
    id,
    name,
    slug: toTextOrNull(raw.slug),
    description: toTextOrNull(raw.description),
    districtCount: toNumberOrNull(raw.district_count),
  };
}

function normalizeHeritageRecord(raw) {
  const id = toNumberOrNull(raw?.id);
  const title = toTextOrNull(raw?.title);
  if (id === null || !title) return null;
  return {
    id,
    districtId: toNumberOrNull(raw.district_id),
    districtName: toTextOrNull(raw.district_name),
    districtSlug: toTextOrNull(raw.district_slug),
    divisionId: toNumberOrNull(raw.division_id),
    divisionName: toTextOrNull(raw.division_name),
    divisionSlug: toTextOrNull(raw.division_slug),
    categoryId: toNumberOrNull(raw.category_id),
    categoryName: toTextOrNull(raw.category_name),
    categorySlug: toTextOrNull(raw.category_slug),
    specialtyTag: toTextOrNull(raw.specialty_tag),
    title,
    summary: toTextOrNull(raw.summary),
    details: toTextOrNull(raw.details),
    primaryImageUrl: toTextOrNull(raw.primary_image_url),
  };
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

  const record = payload.data;
  return {
    ...record,
    linked_destinations: Array.isArray(record.linked_destinations)
      ? record.linked_destinations.filter((item) => item && typeof item === 'object')
      : [],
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

/**
 * Fetch all districts from GET /api/districts and normalize fields for Destinations.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<Array<object>>}
 */
export async function fetchDestinationDistricts({ signal } = {}) {
  const payload = await requestEndpoint(
    '/api/districts',
    'districts',
    Array.isArray,
    { signal }
  );
  return payload.data.map(normalizeDistrict).filter(Boolean);
}

let cachedDivisionsPromise = null;
let cachedDivisionsData = null;

/**
 * Fetch all divisions from GET /api/divisions and normalize fields for Destinations.
 * Deduplicates concurrent and repeated reads cleanly while allowing retries on failure.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<Array<object>>}
 */
export async function fetchDestinationDivisions({ signal } = {}) {
  if (cachedDivisionsData) {
    return cachedDivisionsData;
  }

  if (!cachedDivisionsPromise) {
    cachedDivisionsPromise = requestEndpoint(
      '/api/divisions',
      'divisions',
      Array.isArray
    )
      .then((payload) => {
        const normalized = payload.data.map(normalizeDivision).filter(Boolean);
        cachedDivisionsData = normalized;
        return normalized;
      })
      .catch((error) => {
        cachedDivisionsPromise = null;
        throw error;
      });
  }

  if (!signal) {
    return cachedDivisionsPromise;
  }

  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    cachedDivisionsPromise.then(
      (data) => {
        signal.removeEventListener('abort', onAbort);
        resolve(data);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
}

async function fetchPaginatedHeritage(buildUrl, { signal } = {}) {
  const MAX_PAGES = 50;
  const allRecords = [];
  const seenIds = new Set();
  const limit = 100;
  let offset = 0;
  let authoritativeTotal = null;
  let pageCount = 0;

  while (true) {
    if (pageCount >= MAX_PAGES) {
      throw new Error('Exceeded maximum heritage pagination depth');
    }
    pageCount += 1;

    const payload = await requestEndpoint(
      buildUrl(limit, offset),
      'heritage records',
      Array.isArray,
      { signal }
    );

    const rawRows = payload.data;
    const returnedCount = rawRows.length;
    const total = toNumberOrNull(payload.pagination?.total);
    if (total !== null && total >= 0) {
      authoritativeTotal = total;
    }
    const rawLimit = toNumberOrNull(payload.pagination?.limit);
    const pageLimit = rawLimit !== null && rawLimit > 0 ? rawLimit : limit;

    if (returnedCount === 0) {
      if (authoritativeTotal !== null && offset < authoritativeTotal) {
        throw new Error('Incomplete paginated response from heritage API');
      }
      break;
    }

    let addedCount = 0;
    const pageRecords = rawRows
      .map(normalizeHeritageRecord)
      .filter(Boolean);
    for (const record of pageRecords) {
      if (!seenIds.has(record.id)) {
        seenIds.add(record.id);
        allRecords.push(record);
        addedCount += 1;
      }
    }

    if (addedCount === 0) {
      throw new Error('Pagination made no progress from heritage API');
    }

    offset += returnedCount;

    if (authoritativeTotal !== null) {
      if (offset >= authoritativeTotal) break;
    } else if (returnedCount < pageLimit) {
      break;
    }
  }

  return {
    records: allRecords,
    total: authoritativeTotal ?? allRecords.length,
  };
}

/**
 * Fetch all published heritage records across pages from GET /api/heritage
 * using pagination metadata so records beyond the first page are not omitted.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<Array<object>>}
 */
export async function fetchAllHeritageRecords({ sort, signal } = {}) {
  const sortParam = sort ? `&sort=${encodeURIComponent(sort)}` : '';
  const { records } = await fetchPaginatedHeritage(
    (limit, offset) => `/api/heritage?limit=${limit}&offset=${offset}${sortParam}`,
    { signal }
  );
  return records;
}

/**
 * Fetch all published heritage records belonging to a specific division.
 *
 * @param {string | number} divisionId
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ records: Array<object>, total: number }>}
 */
export async function fetchHeritageByDivision(divisionId, { signal } = {}) {
  const validDivisionId = parsePositiveHeritageId(divisionId);
  if (!validDivisionId) {
    const error = new Error('Invalid division ID');
    error.status = 400;
    throw error;
  }

  return fetchPaginatedHeritage(
    (limit, offset) =>
      `/api/heritage?division_id=${validDivisionId}&sort=oldest&limit=${limit}&offset=${offset}`,
    { signal }
  );
}

/**
 * Fetch districts belonging to a specific division from GET /api/districts?division_id=...
 *
 * @param {string | number} divisionId
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ districts: Array<object>, total: number }>}
 */
export async function fetchDistrictsByDivision(divisionId, { signal } = {}) {
  const validDivisionId = parsePositiveHeritageId(divisionId);
  if (!validDivisionId) {
    const error = new Error('Invalid division ID');
    error.status = 400;
    throw error;
  }

  const payload = await requestEndpoint(
    `/api/districts?division_id=${validDivisionId}&limit=100&offset=0`,
    'districts',
    Array.isArray,
    { signal }
  );

  const districts = payload.data.map(normalizeDistrict).filter(Boolean);
  const total = toNumberOrNull(payload.pagination?.total) ?? districts.length;
  return { districts, total };
}

/**
 * Filter normalized heritage records by numeric districtId.
 *
 * @param {Array<object>} records
 * @param {string | number | null | undefined} districtId
 * @returns {Array<object>}
 */
export function filterHeritageByDistrict(records, districtId) {
  const targetId = toNumberOrNull(districtId);
  if (targetId === null || !Array.isArray(records)) return [];
  return records.filter((record) => record?.districtId === targetId);
}

/**
 * Fetch a paginated slice of published heritage records with authoritative pagination metadata.
 *
 * @param {object} [options]
 * @param {number} [options.limit]
 * @param {number} [options.offset]
 * @param {string} [options.sort]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ records: Array<object>, pagination: { total: number | null, limit: number, offset: number }, isComplete: boolean }>}
 */
export async function fetchHeritageCatalogPage({
  limit = 100,
  offset = 0,
  sort = 'oldest',
  signal,
} = {}) {
  const payload = await requestEndpoint(
    `/api/heritage?sort=${encodeURIComponent(sort)}&limit=${limit}&offset=${offset}`,
    'heritage archive',
    Array.isArray,
    { signal }
  );

  const records = payload.data.map(normalizeHeritageRecord).filter(Boolean);
  const total = toNumberOrNull(payload.pagination?.total);
  const pageLimit = toNumberOrNull(payload.pagination?.limit) ?? limit;
  const pageOffset = toNumberOrNull(payload.pagination?.offset) ?? offset;
  const isComplete =
    pageOffset === 0 && total !== null && records.length === total;

  return {
    records,
    pagination: { total, limit: pageLimit, offset: pageOffset },
    isComplete,
  };
}
