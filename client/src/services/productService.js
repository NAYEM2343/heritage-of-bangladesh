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

export function parsePositiveProductId(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const trimmed = String(value).trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function parseProductSlug(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed.length > 180 || !/^[a-z0-9-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function formatProductPrice(price) {
  const numeric = toNumberOrNull(price);
  if (numeric === null) return null;
  return `BDT ${numeric.toLocaleString('en-US', {
    minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export const PRODUCT_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Listings' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'title_asc', label: 'Name: A to Z' },
];

function normalizeCategory(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = parsePositiveProductId(raw.id);
  const name = toTextOrNull(raw.name);
  if (id === null || !name) return null;
  return {
    id,
    name,
    slug: toTextOrNull(raw.slug),
    publishedCount: toNumberOrNull(raw.published_count) ?? 0,
  };
}

function normalizeImage(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const imageUrl = toTextOrNull(raw.image_url);
  if (!imageUrl) return null;
  return {
    id: toNumberOrNull(raw.id),
    imageUrl,
    isPrimary: Boolean(raw.is_primary),
  };
}

function normalizeProductSummary(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = parsePositiveProductId(raw.id);
  const title = toTextOrNull(raw.title);
  const slug = parseProductSlug(raw.slug);
  if (id === null || !title || !slug) return null;

  return {
    id,
    sellerId: parsePositiveProductId(raw.seller_id),
    categoryId: parsePositiveProductId(raw.category_id),
    districtId: parsePositiveProductId(raw.district_id),
    title,
    slug,
    description: toTextOrNull(raw.description),
    price: toNumberOrNull(raw.price),
    stockQuantity: toNumberOrNull(raw.stock_quantity),
    isPublished: Boolean(raw.is_published),
    shopName: toTextOrNull(raw.shop_name),
    categoryName: toTextOrNull(raw.category_name),
    categorySlug: toTextOrNull(raw.category_slug),
    districtName: toTextOrNull(raw.district_name),
    districtSlug: toTextOrNull(raw.district_slug),
    divisionId: parsePositiveProductId(raw.division_id),
    divisionName: toTextOrNull(raw.division_name),
    divisionSlug: toTextOrNull(raw.division_slug),
    primaryImageUrl: toTextOrNull(raw.primary_image_url),
  };
}

function normalizeProductDetail(raw) {
  const summary = normalizeProductSummary(raw);
  if (!summary) return null;

  const images = Array.isArray(raw.images)
    ? raw.images.map(normalizeImage).filter(Boolean)
    : [];

  return {
    ...summary,
    sellerDescription: toTextOrNull(raw.seller_description),
    sellerOriginDistrictId: parsePositiveProductId(raw.seller_origin_district_id),
    sellerOriginDistrictName: toTextOrNull(raw.seller_origin_district_name),
    primaryImageUrl: summary.primaryImageUrl || images[0]?.imageUrl || null,
    images,
  };
}

export async function fetchProductCategories({ signal } = {}) {
  const payload = await requestEndpoint(
    '/api/products/categories',
    'product categories',
    (data) => Array.isArray(data),
    { signal }
  );

  return payload.data.map(normalizeCategory).filter(Boolean);
}

export async function fetchProducts({
  categoryId,
  districtId,
  divisionId,
  inStock,
  q,
  sort = 'newest',
  limit = 12,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (categoryId) params.set('category_id', String(categoryId));
  if (districtId) params.set('district_id', String(districtId));
  if (divisionId) params.set('division_id', String(divisionId));
  if (inStock) params.set('in_stock', 'true');
  if (typeof q === 'string' && q.trim()) params.set('q', q.trim());
  if (sort) params.set('sort', sort);
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await requestEndpoint(
    `/api/products?${params.toString()}`,
    'marketplace products',
    (data) => Array.isArray(data),
    { signal }
  );

  const products = payload.data.map(normalizeProductSummary).filter(Boolean);
  const total = toNumberOrNull(payload?.pagination?.total) ?? products.length;

  return {
    products,
    pagination: {
      total,
      limit: toNumberOrNull(payload?.pagination?.limit) ?? limit,
      offset: toNumberOrNull(payload?.pagination?.offset) ?? offset,
    },
  };
}

export async function fetchProductBySlug(slug, { signal } = {}) {
  const validSlug = parseProductSlug(slug);
  if (!validSlug) {
    const error = new Error('Product not found');
    error.status = 404;
    throw error;
  }

  const payload = await requestEndpoint(
    `/api/products/slug/${encodeURIComponent(validSlug)}`,
    'product detail',
    (data) => Boolean(data && typeof data === 'object' && !Array.isArray(data)),
    { signal }
  );

  const detail = normalizeProductDetail(payload.data);
  if (!detail) {
    throw new Error('Unexpected response format from product detail API');
  }

  return detail;
}
