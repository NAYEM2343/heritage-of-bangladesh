import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Package } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import {
  FULFILLMENT_TRANSITIONS,
  formatOrderTimestamp,
  getOrderStatusBadgeClass,
} from '../services/orderService.js';
import {
  formatProductPrice,
  parsePositiveProductId,
} from '../services/productService.js';
import {
  fetchSellerOrderById,
  updateSellerOrderStatus,
} from '../services/sellerService.js';
import './SellerOrderDetailPage.css';

const ACTION_LABELS = {
  CONFIRMED: 'Confirm Order',
  PROCESSING: 'Start Processing',
  SHIPPED: 'Mark as Shipped',
  DELIVERED: 'Mark as Delivered',
};

export default function SellerOrderDetailPage() {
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

    fetchSellerOrderById(validOrderId, { signal: controller.signal })
      .then((detail) => {
        if (controller.signal.aborted) return;
        setOrder(detail);
        setStatus('ready');
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        setOrder(null);
        setErrorMessage(error?.message || 'Unable to load seller order details.');
        if (error?.status === 403) {
          setStatus('denied');
        } else if (error?.status === 404 || error?.status === 400) {
          setStatus('not_found');
        } else {
          setStatus('error');
        }
      });

    return () => controller.abort();
  }, [validOrderId, reloadCount]);

  const handleRetry = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  async function handleStatusChange(nextStatus) {
    if (!order || order.is_multi_seller || isUpdating) return;
    setIsUpdating(true);
    setActionAlert({ type: '', message: '' });

    try {
      const updated = await updateSellerOrderStatus(order.id, nextStatus);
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

  const shippingAddress = order?.shipping_address || null;
  const items = Array.isArray(order?.items) ? order.items : [];
  const locationSummary = [
    shippingAddress?.district_name,
    shippingAddress?.division_name,
  ]
    .filter(Boolean)
    .join(', ');

  const allowedTransitions = order && !order.is_multi_seller
    ? FULFILLMENT_TRANSITIONS[order.order_status] || []
    : [];
  const forwardTransitions = allowedTransitions.filter(
    (s) => s !== 'CANCELLED'
  );
  const canCancel = allowedTransitions.includes('CANCELLED');

  return (
    <section
      className="hb-seller-order-detail"
      aria-label="Seller order detail"
    >
      <div className="hb-seller-order-detail__container">
        <nav className="hb-seller-order-detail__nav" aria-label="Breadcrumb">
          <Link
            to="/marketplace/seller/orders"
            className="hb-seller-order-detail__back"
          >
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Back to Seller Orders</span>
          </Link>
        </nav>

        {status === 'loading' && (
          <div className="hb-seller-order-detail__state" role="status">
            <h1 className="hb-h2 hb-seller-order-detail__state-title">
              Loading seller order…
            </h1>
            <p className="hb-prose hb-seller-order-detail__state-text">
              Retrieving your shop’s items and delivery information.
            </p>
          </div>
        )}

        {status === 'denied' && (
          <div className="hb-seller-order-detail__state" role="alert">
            <p className="hb-eyebrow hb-seller-order-detail__eyebrow">
              HTTP 403 · Seller Approval Required
            </p>
            <h1 className="hb-h2 hb-seller-order-detail__state-title">
              Seller Order Unavailable
            </h1>
            <p className="hb-prose hb-seller-order-detail__state-text">
              {errorMessage}
            </p>
            <div className="hb-seller-order-detail__state-actions">
              <Button variant="brand" to="/marketplace/sell">
                Check Seller Application
              </Button>
              <Button variant="secondary" to="/marketplace">
                Return to Marketplace
              </Button>
            </div>
          </div>
        )}

        {status === 'not_found' && (
          <div className="hb-seller-order-detail__state" role="status">
            <h1 className="hb-h2 hb-seller-order-detail__state-title">
              Order not found
            </h1>
            <p className="hb-prose hb-seller-order-detail__state-text">
              No order matching that ID contains items from your seller account.
            </p>
            <Button variant="primary" to="/marketplace/seller/orders">
              Back to Seller Orders
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-seller-order-detail__state" role="alert">
            <h1 className="hb-h2 hb-seller-order-detail__state-title">
              Unable to load order
            </h1>
            <p className="hb-prose hb-seller-order-detail__state-text">
              {errorMessage}
            </p>
            <div className="hb-seller-order-detail__state-actions">
              <Button variant="primary" onClick={handleRetry}>
                Retry
              </Button>
              <Button variant="secondary" to="/marketplace/seller/orders">
                Seller Orders
              </Button>
            </div>
          </div>
        )}

        {status === 'ready' && order && (
          <>
            <header className="hb-seller-order-detail__header">
              <div>
                <p className="hb-eyebrow hb-seller-order-detail__eyebrow">
                  SELLER FULFILMENT RECORD
                </p>
                <h1 className="hb-h1 hb-seller-order-detail__title">
                  {order.order_number}
                </h1>
                <div className="hb-seller-order-detail__meta-line">
                  <span className={getOrderStatusBadgeClass(order.order_status)}>
                    {order.order_status}
                  </span>
                  <span>Placed {formatOrderTimestamp(order.placed_at)}</span>
                </div>
              </div>
              <Button variant="secondary" to="/marketplace/seller/orders">
                All Shop Orders
              </Button>
            </header>

            {order.is_multi_seller && (
              <div
                className="hb-seller-order-detail__banner hb-seller-order-detail__banner--warning"
                role="status"
              >
                This is a multi-seller order containing items from other
                approved sellers. Your shop items and delivery address are shown
                below, and the shared order status is managed by an Administrator.
              </div>
            )}

            {actionAlert.message && (
              <div
                className={`hb-seller-order-detail__banner hb-seller-order-detail__banner--${actionAlert.type}`}
                role={actionAlert.type === 'error' ? 'alert' : 'status'}
              >
                {actionAlert.message}
              </div>
            )}

            <div className="hb-seller-order-detail__layout">
              <div className="hb-seller-order-detail__panel">
                <h2 className="hb-h3 hb-seller-order-detail__section-title">
                  Your Items in This Order ({items.length})
                </h2>
                <ul className="hb-seller-order-detail__items">
                  {items.map((item) => (
                    <li key={item.id} className="hb-seller-order-detail__item">
                      <div className="hb-seller-order-detail__thumb">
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
                      <div className="hb-seller-order-detail__item-info">
                        <h3 className="hb-seller-order-detail__item-title">
                          {item.product_title_snapshot}
                        </h3>
                        <p className="hb-seller-order-detail__item-meta">
                          Unit price:{' '}
                          {formatProductPrice(item.unit_price_snapshot) ||
                            `BDT ${item.unit_price_snapshot}`}{' '}
                          × {item.quantity}
                        </p>
                      </div>
                      <p className="hb-seller-order-detail__item-total">
                        {formatProductPrice(item.line_total) ||
                          `BDT ${item.line_total}`}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <aside
                className="hb-seller-order-detail__sidebar"
                aria-label="Seller subtotal, shipping, and status actions"
              >
                <div className="hb-seller-order-detail__panel">
                  <h2 className="hb-h3 hb-seller-order-detail__section-title">
                    Seller Summary
                  </h2>
                  <dl className="hb-seller-order-detail__rows">
                    <div className="hb-seller-order-detail__row">
                      <dt>Your items</dt>
                      <dd>{order.seller_item_count}</dd>
                    </div>
                    <div className="hb-seller-order-detail__row">
                      <dt>Total quantity</dt>
                      <dd>{order.seller_total_quantity}</dd>
                    </div>
                    <div className="hb-seller-order-detail__row">
                      <dt>Your subtotal</dt>
                      <dd>
                        {formatProductPrice(order.seller_subtotal_amount) ||
                          `BDT ${order.seller_subtotal_amount}`}
                      </dd>
                    </div>
                  </dl>
                </div>

                {shippingAddress && (
                  <div className="hb-seller-order-detail__panel">
                    <h2 className="hb-h3 hb-seller-order-detail__section-title">
                      Delivery Address
                    </h2>
                    <div className="hb-seller-order-detail__address">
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

                {!order.is_multi_seller && allowedTransitions.length > 0 && (
                  <div className="hb-seller-order-detail__panel">
                    <h2 className="hb-h3 hb-seller-order-detail__section-title">
                      Fulfilment Actions
                    </h2>
                    <div className="hb-seller-order-detail__actions-stack">
                      {forwardTransitions.length > 0 && (
                        <div className="hb-seller-order-detail__btn-row">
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
                            className="hb-seller-order-detail__danger-btn"
                            disabled={isUpdating}
                            onClick={() => setConfirmCancel(true)}
                          >
                            Cancel Order
                          </button>
                        </div>
                      )}

                      {canCancel && confirmCancel && (
                        <div
                          className="hb-seller-order-detail__actions-stack"
                          role="region"
                          aria-label="Confirm seller cancellation"
                        >
                          <p className="hb-seller-order-detail__hint">
                            Confirm cancelling order{' '}
                            <strong>{order.order_number}</strong>? Product stock
                            will be restored and cannot be reversed.
                          </p>
                          <div className="hb-seller-order-detail__btn-row">
                            <button
                              type="button"
                              className="hb-seller-order-detail__danger-btn"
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
