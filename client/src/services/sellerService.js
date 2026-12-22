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
      divisionId: d.division_id != null ? Number(d.division_id) : null,
      divisionName: d.division_name || null,
    }));
}

export async function fetchSellerProductsDashboard({ signal } = {}) {
  const payload = await apiRequest('/api/sellers/me/products', {
    method: 'GET',
    signal,
  });
  return payload?.data || { seller: null, counts: { total: 0, published: 0, unpublished: 0 }, products: [] };
}

export async function fetchSellerProductById(id, { signal } = {}) {
  const payload = await apiRequest(
    `/api/sellers/me/products/${encodeURIComponent(id)}`,
    {
      method: 'GET',
      signal,
    }
  );
  return payload?.data || null;
}

export async function createSellerProduct(productData, { signal } = {}) {
  const payload = await apiRequest('/api/sellers/me/products', {
    method: 'POST',
    body: productData,
    signal,
  });
  return payload;
}

export async function updateSellerProduct(id, productData, { signal } = {}) {
  const payload = await apiRequest(
    `/api/sellers/me/products/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: productData,
      signal,
    }
  );
  return payload;
}

export async function publishSellerProduct(id, { signal } = {}) {
  const payload = await apiRequest(
    `/api/sellers/me/products/${encodeURIComponent(id)}/publish`,
    {
      method: 'PATCH',
      signal,
    }
  );
  return payload;
}

export async function unpublishSellerProduct(id, { signal } = {}) {
  const payload = await apiRequest(
    `/api/sellers/me/products/${encodeURIComponent(id)}/unpublish`,
    {
      method: 'PATCH',
      signal,
    }
  );
  return payload;
}

export async function uploadSellerProductImages(id, files, { signal } = {}) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('images', file);
  }
  const payload = await apiRequest(
    `/api/sellers/me/products/${encodeURIComponent(id)}/images`,
    {
      method: 'POST',
      body: formData,
      signal,
    }
  );
  return payload;
}

export async function setSellerProductPrimaryImage(id, imageId, { signal } = {}) {
  const payload = await apiRequest(
    `/api/sellers/me/products/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}/primary`,
    {
      method: 'PATCH',
      signal,
    }
  );
  return payload;
}

export async function deleteSellerProductImage(id, imageId, { signal } = {}) {
  const payload = await apiRequest(
    `/api/sellers/me/products/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
    {
      method: 'DELETE',
      signal,
    }
  );
  return payload;
}

export async function fetchSellerOrders({
  order_status,
  limit = 10,
  offset = 0,
  signal,
} = {}) {
  const params = new URLSearchParams();
  if (order_status && order_status !== 'ALL') {
    params.set('order_status', order_status);
  }
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const payload = await apiRequest(
    `/api/sellers/me/orders?${params.toString()}`,
    {
      method: 'GET',
      signal,
    }
  );

  return {
    orders: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export async function fetchSellerOrderById(orderId, { signal } = {}) {
  const payload = await apiRequest(
    `/api/sellers/me/orders/${encodeURIComponent(orderId)}`,
    {
      method: 'GET',
      signal,
    }
  );
  return payload?.data || null;
}

export async function updateSellerOrderStatus(orderId, status) {
  const payload = await apiRequest(
    `/api/sellers/me/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      body: { status },
    }
  );
  return payload?.data || null;
}
