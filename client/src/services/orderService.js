import { apiRequest } from './api.js';

export async function placeOrder({
  recipient_name,
  phone,
  district_id,
  address_line,
  postal_code,
}) {
  const body = {
    recipient_name,
    phone,
    district_id: Number(district_id),
    address_line,
  };
  if (postal_code && postal_code.trim()) {
    body.postal_code = postal_code.trim();
  }

  const payload = await apiRequest('/api/orders', {
    method: 'POST',
    body,
  });
  return payload?.data || null;
}

export async function fetchOrders({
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

  const payload = await apiRequest(`/api/orders?${params.toString()}`, {
    method: 'GET',
    signal,
  });

  return {
    orders: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || { total: 0, limit, offset },
  };
}

export const ORDER_STATUS_FILTERS = [
  { value: 'ALL', label: 'All Orders' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const FULFILLMENT_TRANSITIONS = Object.freeze({
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
});

export const FULFILLMENT_ACTION_LABELS = Object.freeze({
  CONFIRMED: 'Confirm Order',
  PROCESSING: 'Start Processing',
  SHIPPED: 'Mark as Shipped',
  DELIVERED: 'Mark as Delivered',
});

export function formatOrderDate(value) {
  if (!value) return 'Date unavailable';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatOrderTimestamp(value) {
  if (!value) return 'Date unavailable';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable';
  return parsed.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getOrderStatusBadgeClass(status) {
  const normalized = String(status || '').toLowerCase();
  if (
    ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].includes(
      normalized
    )
  ) {
    return `hb-order-status-badge hb-order-status-badge--${normalized}`;
  }
  return 'hb-order-status-badge';
}

export async function fetchOrderById(orderId, { signal } = {}) {
  const payload = await apiRequest(
    `/api/orders/${encodeURIComponent(orderId)}`,
    {
      method: 'GET',
      signal,
    }
  );
  return payload?.data || null;
}

export async function cancelMyOrder(orderId) {
  const payload = await apiRequest(
    `/api/orders/${encodeURIComponent(orderId)}/cancel`,
    {
      method: 'PATCH',
    }
  );
  return payload?.data || null;
}
