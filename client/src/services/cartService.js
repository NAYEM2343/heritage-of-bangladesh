import { apiRequest } from './api.js';

function normalizeCartItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: Number(raw.id),
    product_id: Number(raw.product_id),
    title: raw.title || '',
    slug: raw.slug || '',
    unit_price: Number(raw.unit_price),
    quantity: Number(raw.quantity),
    stock_quantity: Number(raw.stock_quantity),
    primary_image_url: raw.primary_image_url || null,
    shop_name: raw.shop_name || '',
    category_name: raw.category_name || '',
    district_name: raw.district_name || '',
    line_total: Number(raw.line_total),
    is_available: Boolean(raw.is_available),
    availability_status: raw.availability_status || 'AVAILABLE',
    added_at: raw.added_at || null,
  };
}

function normalizeCartResponse(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const items = Array.isArray(data.items)
    ? data.items.map(normalizeCartItem).filter(Boolean)
    : [];

  return {
    cart_id: data.cart_id ?? null,
    items,
    item_count: Number(data.item_count ?? items.length),
    total_quantity: Number(data.total_quantity ?? 0),
    subtotal_amount: Number(data.subtotal_amount ?? 0),
    has_unavailable_items: Boolean(data.has_unavailable_items),
    updated_at: data.updated_at ?? null,
  };
}

export async function fetchCart({ signal } = {}) {
  const payload = await apiRequest('/api/cart', {
    method: 'GET',
    signal,
  });
  return normalizeCartResponse(payload?.data);
}

export async function addCartItem(productId, quantity = 1) {
  const payload = await apiRequest('/api/cart/items', {
    method: 'POST',
    body: {
      product_id: Number(productId),
      quantity: Number(quantity),
    },
  });
  return normalizeCartResponse(payload?.data);
}

export async function updateCartItemQuantity(itemId, quantity) {
  const payload = await apiRequest(
    `/api/cart/items/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      body: { quantity: Number(quantity) },
    }
  );
  return normalizeCartResponse(payload?.data);
}

export async function removeCartItem(itemId) {
  const payload = await apiRequest(
    `/api/cart/items/${encodeURIComponent(itemId)}`,
    {
      method: 'DELETE',
    }
  );
  return normalizeCartResponse(payload?.data);
}

export async function clearCart() {
  const payload = await apiRequest('/api/cart', {
    method: 'DELETE',
  });
  return normalizeCartResponse(payload?.data);
}
