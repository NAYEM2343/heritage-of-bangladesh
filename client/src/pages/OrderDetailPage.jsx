import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { ArrowLeft, Package } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import {
  cancelMyOrder,
  fetchOrderById,
  formatOrderTimestamp,
  getOrderStatusBadgeClass,
} from '../services/orderService.js';
import {
  formatProductPrice,
  parsePositiveProductId,
} from '../services/productService.js';
import './OrderDetailPage.css';

export default function OrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const validOrderId = parsePositiveProductId(id);
  const orderJustPlaced = Boolean(location.state?.orderJustPlaced);

  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState(validOrderId ? 'loading' : 'not_found');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelFeedback, setCancelFeedback] = useState('');
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    if (!validOrderId) {
      setOrder(null);
      setStatus('not_found');
      return undefined;
    }

    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');
    setShowCancelConfirm(false);
    setCancelFeedback('');
    setCancelError('');

    fetchOrderById(validOrderId, { signal: controller.signal })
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

  async function handleConfirmCancel() {
    if (!order || order.order_status !== 'PENDING' || isCancelling) return;
    setIsCancelling(true);
    setCancelError('');
    setCancelFeedback('');

    try {
      const updated = await cancelMyOrder(order.id);
      if (updated) {
        setOrder(updated);
      }
      setShowCancelConfirm(false);
      setCancelFeedback('Order cancelled successfully. Ordered item stock has been restored.');
    } catch (error) {
      setCancelError(error?.message || 'Unable to cancel this order.');
    } finally {
      setIsCancelling(false);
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

  return (
    <section className="hb-order-detail" aria-label="Order detail">
      <div className="hb-order-detail__container">
        <nav className="hb-order-detail__nav" aria-label="Breadcrumb">
          <Link to="/orders" className="hb-order-detail__back">
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Back to Order History</span>
          </Link>
        </nav>

        {status === 'loading' && (
          <div className="hb-order-detail__state" role="status" aria-live="polite">
            <h1 className="hb-h2 hb-order-detail__state-title">
              Loading order details…
            </h1>
            <p className="hb-prose hb-order-detail__state-text">
              Retrieving order items and shipping details.
            </p>
          </div>
        )}

        {status === 'not_found' && (
          <div className="hb-order-detail__state" role="status">
            <h1 className="hb-h2 hb-order-detail__state-title">Order not found</h1>
            <p className="hb-prose hb-order-detail__state-text">
              We could not find an order matching that ID on your account.
            </p>
            <div className="hb-order-detail__state-actions">
              <Button variant="primary" to="/orders">
                View Order History
              </Button>
              <Button variant="secondary" to="/marketplace">
                Browse Marketplace
              </Button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-order-detail__state" role="alert">
            <h1 className="hb-h2 hb-order-detail__state-title">
              Unable to load order
            </h1>
            <p className="hb-prose hb-order-detail__state-text">{errorMessage}</p>
            <div className="hb-order-detail__state-actions">
              <Button variant="primary" onClick={handleRetry}>
                Retry
              </Button>
              <Button variant="secondary" to="/orders">
                Order History
              </Button>
            </div>
          </div>
        )}

        {status === 'ready' && order && (
          <>
            {orderJustPlaced && !cancelFeedback && (
              <div className="hb-order-detail__banner" role="status">
                Order {order.order_number} has been placed successfully.
              </div>
            )}

            {cancelFeedback && (
              <div className="hb-order-detail__banner" role="status">
                {cancelFeedback}
              </div>
            )}

            {cancelError && (
              <div className="hb-order-detail__alert-error" role="alert">
                {cancelError}
              </div>
            )}

            <header className="hb-order-detail__header">
              <div>
                <p className="hb-mono hb-order-detail__eyebrow">ORDER RECORD</p>
                <h1 className="hb-h1 hb-order-detail__title">
                  {order.order_number}
                </h1>
                <div className="hb-order-detail__meta-line">
                  <span className={getStatusBadgeClass(order.order_status)}>
                    {order.order_status}
                  </span>
                  <span>Placed {formatOrderTimestamp(order.placed_at)}</span>
                </div>
              </div>
              <Button variant="secondary" to="/marketplace">
                Continue Shopping
              </Button>
            </header>

            <div className="hb-order-detail__layout">
              <div className="hb-order-detail__items-card">
                <h2 className="hb-h3 hb-order-detail__section-title">
                  Items Ordered ({items.length})
                </h2>

                {items.length === 0 ? (
                  <p className="hb-prose">No item snapshots were returned for this order.</p>
                ) : (
                  <ul className="hb-order-detail__items">
                    {items.map((item) => (
                      <li key={item.id} className="hb-order-detail__item">
                        <div className="hb-order-detail__thumb">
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

                        <div className="hb-order-detail__item-info">
                          <h3 className="hb-order-detail__item-title">
                            {item.product_slug ? (
                              <Link
                                to={`/marketplace/${item.product_slug}`}
                                className="hb-order-detail__item-link"
                              >
                                {item.product_title_snapshot}
                              </Link>
                            ) : (
                              item.product_title_snapshot
                            )}
                          </h3>
                          {item.shop_name && (
                            <p className="hb-order-detail__item-meta">
                              Sold by {item.shop_name}
                            </p>
                          )}
                          <p className="hb-order-detail__item-meta">
                            Unit price:{' '}
                            {formatProductPrice(item.unit_price_snapshot) ||
                              `BDT ${item.unit_price_snapshot}`}{' '}
                            × {item.quantity}
                          </p>
                        </div>

                        <p className="hb-order-detail__item-total">
                          {formatProductPrice(item.line_total) ||
                            `BDT ${item.line_total}`}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <aside className="hb-order-detail__sidebar" aria-label="Order summary and shipping">
                <div className="hb-order-detail__panel">
                  <h2 className="hb-h3 hb-order-detail__section-title">
                    Order Totals
                  </h2>
                  <dl className="hb-order-detail__rows">
                    <div className="hb-order-detail__row">
                      <dt>Subtotal</dt>
                      <dd>
                        {formatProductPrice(order.subtotal_amount) ||
                          `BDT ${order.subtotal_amount}`}
                      </dd>
                    </div>
                    <div className="hb-order-detail__row">
                      <dt>Shipping fee</dt>
                      <dd>
                        {Number(order.shipping_fee) === 0
                          ? 'BDT 0'
                          : formatProductPrice(order.shipping_fee) ||
                            `BDT ${order.shipping_fee}`}
                      </dd>
                    </div>
                    <div className="hb-order-detail__row hb-order-detail__row--total">
                      <dt>Total</dt>
                      <dd>
                        {formatProductPrice(order.total_amount) ||
                          `BDT ${order.total_amount}`}
                      </dd>
                    </div>
                  </dl>
                </div>

                {shippingAddress && (
                  <div className="hb-order-detail__panel">
                    <h2 className="hb-h3 hb-order-detail__section-title">
                      Shipping Address
                    </h2>
                    <div className="hb-order-detail__address">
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

                {order.order_status === 'PENDING' && (
                  <div className="hb-order-detail__panel">
                    <h2 className="hb-h3 hb-order-detail__section-title">
                      Order Actions
                    </h2>
                    {!showCancelConfirm ? (
                      <div className="hb-order-detail__cancel-box">
                        <p className="hb-order-detail__cancel-hint">
                          You can cancel this order while it is still pending.
                        </p>
                        <button
                          type="button"
                          className="hb-order-detail__cancel-btn"
                          onClick={() => {
                            setCancelError('');
                            setShowCancelConfirm(true);
                          }}
                        >
                          Cancel Order
                        </button>
                      </div>
                    ) : (
                      <div className="hb-order-detail__cancel-confirm" role="region" aria-label="Confirm order cancellation">
                        <p className="hb-order-detail__cancel-hint">
                          Are you sure you want to cancel order{' '}
                          <strong>{order.order_number}</strong>? This action
                          cannot be undone.
                        </p>
                        <div className="hb-order-detail__cancel-actions">
                          <button
                            type="button"
                            className="hb-order-detail__cancel-btn"
                            disabled={isCancelling}
                            onClick={handleConfirmCancel}
                          >
                            {isCancelling ? 'Cancelling…' : 'Confirm Cancel'}
                          </button>
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={isCancelling}
                            onClick={() => setShowCancelConfirm(false)}
                          >
                            Keep Order
                          </Button>
                        </div>
                      </div>
                    )}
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
