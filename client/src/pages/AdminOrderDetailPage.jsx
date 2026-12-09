import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Package } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import {
  fetchAdminOrderById,
  updateAdminOrderStatus,
} from '../services/adminService.js';
import {
  FULFILLMENT_TRANSITIONS,
  formatOrderTimestamp,
  getOrderStatusBadgeClass,
} from '../services/orderService.js';
import {
  formatProductPrice,
  parsePositiveProductId,
} from '../services/productService.js';
import './AdminOrderDetailPage.css';

const ACTION_LABELS = {
  CONFIRMED: 'Confirm Order',
  PROCESSING: 'Start Processing',
  SHIPPED: 'Mark as Shipped',
  DELIVERED: 'Mark as Delivered',
};

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const validOrderId = parsePositiveProductId(id);

  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState(validOrderId ? 'loading' : 'not_found');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const [isUpdating, setIsUpdating] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [actionAlert, setActionAlert] = useState({ type: '', message: '' });

  useEffect(() => {
    if (!validOrderId) {
      setOrder(null);
      setStatus('not_found');
      return undefined;
    }

    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');
    setConfirmCancel(false);
    setActionAlert({ type: '', message: '' });

    fetchAdminOrderById(validOrderId, { signal: controller.signal })
      .then((detail) => {
        if (controller.signal.aborted) return;
        setOrder(detail);
        setStatus('ready');
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        setOrder(null);
        setErrorMessage(error?.message || 'Unable to load order details.');
        setStatus(
          error?.status === 404 || error?.status === 400 ? 'not_found' : 'error'
        );
      });

    return () => controller.abort();
  }, [validOrderId, reloadCount]);

  const handleRetry = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  async function handleStatusChange(nextStatus) {
    if (!order || isUpdating) return;
    setIsUpdating(true);
    setActionAlert({ type: '', message: '' });

    try {
      const updated = await updateAdminOrderStatus(order.id, nextStatus);
      if (updated) {
        setOrder(updated);
      }
      setConfirmCancel(false);
      setActionAlert({
        type: 'success',
        message: `Order status updated to ${updated?.order_status || nextStatus}.`,
      });
    } catch (error) {
      setActionAlert({
        type: 'error',
        message: error?.message || 'Unable to update order status.',
      });
    } finally {
      setIsUpdating(false);
    }
  }

  const buyer = order?.buyer || null;
  const shippingAddress = order?.shipping_address || null;
  const items = Array.isArray(order?.items) ? order.items : [];
  const locationSummary = [
    shippingAddress?.district_name,
    shippingAddress?.division_name,
  ]
    .filter(Boolean)
    .join(', ');

  const allowedTransitions = order
    ? FULFILLMENT_TRANSITIONS[order.order_status] || []
    : [];
  const forwardTransitions = allowedTransitions.filter(
    (s) => s !== 'CANCELLED'
  );
  const canCancel = allowedTransitions.includes('CANCELLED');

  return (
    <section
      className="hb-admin-order-detail"
      aria-label="Admin order detail"
    >
      <div className="hb-admin-order-detail__container">
        <nav className="hb-admin-order-detail__nav" aria-label="Breadcrumb">
          <Link to="/admin/orders" className="hb-admin-order-detail__back">
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Back to Order Management</span>
          </Link>
        </nav>

        {status === 'loading' && (
          <div className="hb-admin-order-detail__state" role="status">
            <h1 className="hb-h2 hb-admin-order-detail__state-title">
              Loading order record…
            </h1>
            <p className="hb-prose hb-admin-order-detail__state-text">
              Retrieving order items, buyer summary, and shipping details.
            </p>
          </div>
        )}

        {status === 'not_found' && (
          <div className="hb-admin-order-detail__state" role="status">
            <h1 className="hb-h2 hb-admin-order-detail__state-title">
              Order not found
            </h1>
            <p className="hb-prose hb-admin-order-detail__state-text">
              No marketplace order matches that identifier.
            </p>
            <Button variant="primary" to="/admin/orders">
              Back to Order Management
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-admin-order-detail__state" role="alert">
            <h1 className="hb-h2 hb-admin-order-detail__state-title">
              Unable to load order
            </h1>
            <p className="hb-prose hb-admin-order-detail__state-text">
              {errorMessage}
            </p>
            <div className="hb-admin-order-detail__state-actions">
              <Button variant="primary" onClick={handleRetry}>
                Retry
              </Button>
              <Button variant="secondary" to="/admin/orders">
                Order Management
              </Button>
            </div>
          </div>
        )}

        {status === 'ready' && order && (
          <>
            <header className="hb-admin-order-detail__header">
              <div>
                <p className="hb-eyebrow hb-admin-order-detail__eyebrow">
                  ADMIN ORDER RECORD ·{' '}
                  {order.is_multi_seller
                    ? `MULTI-SELLER (${order.seller_count} SHOPS)`
                    : 'SINGLE SELLER'}
                </p>
                <h1 className="hb-h1 hb-admin-order-detail__title">
                  {order.order_number}
                </h1>
                <div className="hb-admin-order-detail__meta-line">
                  <span className={getOrderStatusBadgeClass(order.order_status)}>
                    {order.order_status}
                  </span>
                  <span>Placed {formatOrderTimestamp(order.placed_at)}</span>
                </div>
              </div>
              <Button variant="secondary" to="/admin/orders">
                All Orders
              </Button>
            </header>

            {actionAlert.message && (
              <div
                className={`hb-admin-order-detail__banner hb-admin-order-detail__banner--${actionAlert.type}`}
                role={actionAlert.type === 'error' ? 'alert' : 'status'}
              >
                {actionAlert.message}
              </div>
            )}

            <div className="hb-admin-order-detail__layout">
              <div className="hb-admin-order-detail__panel">
                <h2 className="hb-h3 hb-admin-order-detail__section-title">
                  Order Items ({items.length})
                </h2>
                <ul className="hb-admin-order-detail__items">
                  {items.map((item) => (
                    <li key={item.id} className="hb-admin-order-detail__item">
                      <div className="hb-admin-order-detail__thumb">
                        {item.primary_image_url ? (
                          <img
                            src={item.primary_image_url}
                            alt={item.product_title_snapshot}
                            loading="lazy"
                          />
                        ) : (
                          <Package
                            size={20}
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="hb-admin-order-detail__item-info">
                        <h3 className="hb-admin-order-detail__item-title">
                          {item.product_title_snapshot}
                        </h3>
                        <p className="hb-admin-order-detail__item-meta">
                          Seller:{' '}
                          {item.shop_name
                            ? `${item.shop_name} (ID #${item.seller_id})`
                            : `Seller #${item.seller_id}`}
                        </p>
                        <p className="hb-admin-order-detail__item-meta">
                          Unit price:{' '}
                          {formatProductPrice(item.unit_price_snapshot) ||
                            `BDT ${item.unit_price_snapshot}`}{' '}
                          × {item.quantity}
                        </p>
                      </div>
                      <p className="hb-admin-order-detail__item-total">
                        {formatProductPrice(item.line_total) ||
                          `BDT ${item.line_total}`}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <aside
                className="hb-admin-order-detail__sidebar"
                aria-label="Totals, buyer, shipping, and admin status actions"
              >
                <div className="hb-admin-order-detail__panel">
                  <h2 className="hb-h3 hb-admin-order-detail__section-title">
                    Order Totals
                  </h2>
                  <dl className="hb-admin-order-detail__rows">
                    <div className="hb-admin-order-detail__row">
                      <dt>Subtotal</dt>
                      <dd>
                        {formatProductPrice(order.subtotal_amount) ||
                          `BDT ${order.subtotal_amount}`}
                      </dd>
                    </div>
                    <div className="hb-admin-order-detail__row">
                      <dt>Shipping fee</dt>
                      <dd>
                        {Number(order.shipping_fee) === 0
                          ? 'BDT 0'
                          : formatProductPrice(order.shipping_fee) ||
                            `BDT ${order.shipping_fee}`}
                      </dd>
                    </div>
                    <div className="hb-admin-order-detail__row hb-admin-order-detail__row--total">
                      <dt>Total</dt>
                      <dd>
                        {formatProductPrice(order.total_amount) ||
                          `BDT ${order.total_amount}`}
                      </dd>
                    </div>
                  </dl>
                </div>

                {buyer && (
                  <div className="hb-admin-order-detail__panel">
                    <h2 className="hb-h3 hb-admin-order-detail__section-title">
                      Buyer Summary
                    </h2>
                    <div className="hb-admin-order-detail__stack">
                      <strong>{buyer.full_name}</strong>
                      <span>{buyer.email}</span>
                      {buyer.phone && <span>{buyer.phone}</span>}
                      <span>
                        Account #{buyer.id} · {buyer.account_status}
                      </span>
                    </div>
                  </div>
                )}

                {shippingAddress && (
                  <div className="hb-admin-order-detail__panel">
                    <h2 className="hb-h3 hb-admin-order-detail__section-title">
                      Shipping Address
                    </h2>
                    <div className="hb-admin-order-detail__stack">
                      <strong>{shippingAddress.recipient_name}</strong>
                      <span>{shippingAddress.phone}</span>
                      <span>{shippingAddress.address_line}</span>
                      <span>
                        {[locationSummary, shippingAddress.postal_code]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                  </div>
                )}

                {allowedTransitions.length > 0 && (
                  <div className="hb-admin-order-detail__panel">
                    <h2 className="hb-h3 hb-admin-order-detail__section-title">
                      Admin Status Actions
                    </h2>
                    <div className="hb-admin-order-detail__actions-stack">
                      {forwardTransitions.length > 0 && (
                        <div className="hb-admin-order-detail__btn-row">
                          {forwardTransitions.map((nextStatus) => (
                            <Button
                              key={nextStatus}
                              type="button"
                              variant="brand"
                              disabled={isUpdating}
                              onClick={() => handleStatusChange(nextStatus)}
                            >
                              {isUpdating
                                ? 'Updating…'
                                : ACTION_LABELS[nextStatus] || nextStatus}
                            </Button>
                          ))}
                        </div>
                      )}

                      {canCancel && !confirmCancel && (
                        <div>
                          <button
                            type="button"
                            className="hb-admin-order-detail__danger-btn"
                            disabled={isUpdating}
                            onClick={() => setConfirmCancel(true)}
                          >
                            Cancel Order
                          </button>
                        </div>
                      )}

                      {canCancel && confirmCancel && (
                        <div
                          className="hb-admin-order-detail__actions-stack"
                          role="region"
                          aria-label="Confirm admin order cancellation"
                        >
                          <p className="hb-prose">
                            Confirm cancelling order{' '}
                            <strong>{order.order_number}</strong>? Ordered item
                            stock will be restored atomically.
                          </p>
                          <div className="hb-admin-order-detail__btn-row">
                            <button
                              type="button"
                              className="hb-admin-order-detail__danger-btn"
                              disabled={isUpdating}
                              onClick={() => handleStatusChange('CANCELLED')}
                            >
                              {isUpdating ? 'Cancelling…' : 'Confirm Cancel'}
                            </button>
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={isUpdating}
                              onClick={() => setConfirmCancel(false)}
                            >
                              Keep Order
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
