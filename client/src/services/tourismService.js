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

const toCoordinateOrNull = (value, min, max) => {
  const n = toNumberOrNull(value);
  if (n === null || n < min || n > max) return null;
  return n;
};

/**
 * Validate and parse a positive integer destination or district ID.
 *
 * @param {string | number | undefined | null} value
 * @returns {number | null}
 */
export function parsePositiveDestinationId(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const trimmed = String(value).trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function normalizeLocation(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = toNumberOrNull(raw.id);
  const title = toTextOrNull(raw.title);
  const latitude = toCoordinateOrNull(raw.latitude, -90, 90);
  const longitude = toCoordinateOrNull(raw.longitude, -180, 180);
  if (id === null || !title || latitude === null || longitude === null) return null;

  return {
    id,
    districtId: toNumberOrNull(raw.district_id),
    title,
    locationType: toTextOrNull(raw.location_type),
    description: toTextOrNull(raw.description),
    latitude,
    longitude,
  };
}

function normalizeImage(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const url = toTextOrNull(raw.image_url);
  if (!url) return null;
  return {
    id: toNumberOrNull(raw.id),
    imageUrl: url,
    caption: toTextOrNull(raw.caption),
    isPrimary: Boolean(raw.is_primary),
  };
}

function normalizeDestination(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = toNumberOrNull(raw.id);
  const name = toTextOrNull(raw.name);
  if (id === null || !name) return null;

  const locations = Array.isArray(raw.locations)
    ? raw.locations.map(normalizeLocation).filter(Boolean)
    : [];
  const primaryLocation = locations[0] ?? null;

  const latitude = toCoordinateOrNull(raw.latitude, -90, 90) ?? primaryLocation?.latitude ?? null;
  const longitude = toCoordinateOrNull(raw.longitude, -180, 180) ?? primaryLocation?.longitude ?? null;
  const hasVerifiedCoordinates = latitude !== null && longitude !== null;

  const images = Array.isArray(raw.images)
    ? raw.images.map(normalizeImage).filter(Boolean)
    : [];

  return {
    id,
    districtId: toNumberOrNull(raw.district_id),
    categoryId: toNumberOrNull(raw.category_id),
    name,
    slug: toTextOrNull(raw.slug),
    description: toTextOrNull(raw.description),
    bestSeason: toTextOrNull(raw.best_season),
    entryInfo: toTextOrNull(raw.entry_info),
    status: toTextOrNull(raw.status),
    districtName: toTextOrNull(raw.district_name),
    districtSlug: toTextOrNull(raw.district_slug),
    divisionId: toNumberOrNull(raw.division_id),
    divisionName: toTextOrNull(raw.division_name),
    divisionSlug: toTextOrNull(raw.division_slug),
    categoryName: toTextOrNull(raw.category_name),
    categorySlug: toTextOrNull(raw.category_slug),
    primaryImageUrl: toTextOrNull(raw.primary_image_url) ?? images[0]?.imageUrl ?? null,
    images,
    locations,
    latitude: hasVerifiedCoordinates ? latitude : null,
    longitude: hasVerifiedCoordinates ? longitude : null,
  };
}

/**
 * Fetch all published tourism destinations for a single district across pages.
 *
 * @param {string | number} districtId
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<Array<object>>}
 */
export async function fetchDestinationsByDistrict(districtId, { signal } = {}) {
  const validDistrictId = parsePositiveDestinationId(districtId);
  if (!validDistrictId) {
    const error = new Error('Invalid district ID');
    error.status = 400;
    throw error;
  }

  const allDestinations = [];
  const limit = 100;
  let offset = 0;

  while (true) {
    const payload = await requestEndpoint(
      `/api/destinations?district_id=${validDistrictId}&sort=name_asc&limit=${limit}&offset=${offset}`,
      'destinations',
      Array.isArray,
      { signal }
    );

    const pageRows = payload.data.map(normalizeDestination).filter(Boolean);
    allDestinations.push(...pageRows);

    const total = toNumberOrNull(payload.pagination?.total);
    const pageLimit = toNumberOrNull(payload.pagination?.limit) ?? limit;
    const returnedCount = payload.data.length;

    if (returnedCount === 0) break;
    if (total !== null) {
      if (offset + returnedCount >= total) break;
    } else if (returnedCount < pageLimit) {
      break;
    }

    offset += returnedCount;
  }

  return allDestinations;
}

/**
 * Fetch a single published tourism destination by ID with full images and locations.
 *
 * @param {string | number} id
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<object>}
 */
export async function fetchDestinationById(id, { signal } = {}) {
  const validId = parsePositiveDestinationId(id);
  if (!validId) {
    const error = new Error('Invalid destination ID');
    error.status = 400;
    throw error;
  }

  const payload = await requestEndpoint(
    `/api/destinations/${validId}`,
    'destination detail',
    (data) => Boolean(data && typeof data === 'object' && !Array.isArray(data)),
    { signal }
  );

  const normalized = normalizeDestination(payload.data);
  if (!normalized) {
    throw new Error('Unexpected destination record format');
  }
  return normalized;
}

/**
 * Fetch a small page of published destinations plus authoritative total count.
 *
 * @param {object} [options]
 * @param {number} [options.limit]
 * @param {number} [options.offset]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ destinations: Array<object>, total: number | null }>}
 */
export async function fetchDestinationsPreview({ limit = 10, offset = 0, signal } = {}) {
  const payload = await requestEndpoint(
    `/api/destinations?sort=name_asc&limit=${limit}&offset=${offset}`,
    'destinations',
    Array.isArray,
    { signal }
  );

  return {
    destinations: payload.data.map(normalizeDestination).filter(Boolean),
    total: toNumberOrNull(payload.pagination?.total),
  };
}
