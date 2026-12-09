import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Package } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import {
  ORDER_STATUS_FILTERS,
  formatOrderDate,
  getOrderStatusBadgeClass,
} from '../services/orderService.js';
import { formatProductPrice } from '../services/productService.js';
import { fetchSellerOrders } from '../services/sellerService.js';
import './SellerOrdersPage.css';

const PAGE_SIZE = 10;

export default function SellerOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [offset, setOffset] = useState(0);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
  });
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');

    fetchSellerOrders({
      order_status: statusFilter,
      limit: PAGE_SIZE,
      offset,
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setOrders(result.orders);
        setPagination(result.pagination);
        setStatus('ready');
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        setOrders([]);
        setErrorMessage(error?.message || 'Unable to load seller orders.');
        setStatus(error?.status === 403 ? 'denied' : 'error');
      });

    return () => controller.abort();
  }, [statusFilter, offset, reloadCount]);

  const handleFilterChange = useCallback((nextStatus) => {
    setStatusFilter(nextStatus);
    setOffset(0);
  }, []);

  const handleRetry = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  const totalOrders = Number(pagination?.total || 0);
  const hasPrevious = offset > 0;
  const hasNext = offset + orders.length < totalOrders;

  return (
    <section className="hb-seller-orders" aria-labelledby="seller-orders-heading">
      <div className="hb-seller-orders__container">
        <nav className="hb-seller-orders__nav" aria-label="Breadcrumb">
          <Link to="/marketplace/seller" className="hb-seller-orders__back">
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Back to Seller Dashboard</span>
          </Link>
        </nav>

        <header className="hb-seller-orders__header">
          <div>
            <p className="hb-eyebrow hb-seller-orders__eyebrow">
              Seller Fulfilment
            </p>
            <h1 id="seller-orders-heading" className="hb-h1 hb-seller-orders__title">
              Seller Orders
            </h1>
          </div>
          <div className="hb-seller-orders__header-actions">
            <Button variant="secondary" to="/marketplace/seller">
              Products Dashboard
            </Button>
            <Button variant="primary" to="/marketplace">
              Public Marketplace
            </Button>
          </div>
        </header>

        {status === 'denied' && (
          <div className="hb-seller-orders__state" role="alert">
            <p className="hb-eyebrow hb-seller-orders__eyebrow">
              HTTP 403 · Seller Approval Required
            </p>
            <h2 className="hb-h2 hb-seller-orders__state-title">
              Seller Orders Unavailable
            </h2>
            <p className="hb-prose hb-seller-orders__state-text">
              {errorMessage}
            </p>
            <div className="hb-seller-orders__header-actions">
              <Button variant="brand" to="/marketplace/sell">
                Check Seller Application
              </Button>
              <Button variant="secondary" to="/marketplace">
                Return to Marketplace
              </Button>
            </div>
          </div>
        )}

        {status !== 'denied' && (
          <>
            <div className="hb-seller-orders__filters">
              <div
                className="hb-seller-orders__filter-group"
                role="group"
                aria-label="Filter seller orders by status"
              >
                {ORDER_STATUS_FILTERS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`hb-seller-orders__filter-btn${
                      statusFilter === option.value
                        ? ' hb-seller-orders__filter-btn--active'
                        : ''
                    }`}
                    onClick={() => handleFilterChange(option.value)}
                    aria-pressed={statusFilter === option.value}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {status === 'ready' && (
                <p className="hb-mono hb-seller-orders__count">
                  {totalOrders} {totalOrders === 1 ? 'order' : 'orders'}
                </p>
              )}
            </div>

            {status === 'loading' && (
              <div className="hb-seller-orders__state" role="status" aria-live="polite">
                <h2 className="hb-h3 hb-seller-orders__state-title">
                  Loading seller orders…
                </h2>
                <p className="hb-prose hb-seller-orders__state-text">
                  Fetching orders containing your published products.
                </p>
              </div>
            )}

            {status === 'error' && (
              <div className="hb-seller-orders__state" role="alert">
                <h2 className="hb-h3 hb-seller-orders__state-title">
                  Unable to load seller orders
                </h2>
                <p className="hb-prose hb-seller-orders__state-text">
                  {errorMessage}
                </p>
                <Button variant="primary" onClick={handleRetry}>
                  Retry
                </Button>
              </div>
            )}

            {status === 'ready' && orders.length === 0 && (
              <div className="hb-seller-orders__state">
                <Package size={24} strokeWidth={1.5} aria-hidden="true" />
                <h2 className="hb-h3 hb-seller-orders__state-title">
                  {statusFilter === 'ALL'
                    ? 'No orders for your shop yet'
                    : `No ${statusFilter.toLowerCase()} orders`}
                </h2>
                <p className="hb-prose hb-seller-orders__state-text">
                  {statusFilter === 'ALL'
                    ? 'Customer orders containing products from your shop will appear here.'
                    : 'No shop orders matched the selected status filter.'}
                </p>
                {statusFilter === 'ALL' ? (
                  <Button variant="primary" to="/marketplace/seller">
                    Manage Products
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => handleFilterChange('ALL')}
                  >
                    Show All Orders
                  </Button>
                )}
              </div>
            )}

            {status === 'ready' && orders.length > 0 && (
              <>
                <ul className="hb-seller-orders__list">
                  {orders.map((order) => {
                    const locationLabel = [
                      order.shipping_district_name,
                      order.shipping_division_name,
                    ]
                      .filter(Boolean)
                      .join(', ');

                    return (
                      <li key={order.id} className="hb-seller-order-card">
                        <div className="hb-seller-order-card__main">
                          <div className="hb-seller-order-card__top">
                            <p className="hb-seller-order-card__number">
                              {order.order_number}
                            </p>
                            <span
                              className={getOrderStatusBadgeClass(
                                order.order_status
                              )}
                            >
                              {order.order_status}
                            </span>
                            {order.is_multi_seller && (
                              <span className="hb-seller-order-card__multi">
                                Multi-seller
                              </span>
                            )}
                          </div>
                          <p className="hb-seller-order-card__meta">
                            <span>Placed {formatOrderDate(order.placed_at)}</span>
                            <span>
                              Your items: {order.seller_item_count} line(s) ·{' '}
                              {order.seller_total_quantity} qty
                            </span>
                            {order.shipping_recipient_name && (
                              <span>
                                Recipient: {order.shipping_recipient_name}
                              </span>
                            )}
                            {locationLabel && <span>{locationLabel}</span>}
                          </p>
                        </div>

                        <div className="hb-seller-order-card__side">
                          <div>
                            <p className="hb-mono hb-seller-order-card__subtotal-label">
                              Your Subtotal
                            </p>
                            <p className="hb-seller-order-card__subtotal">
                              {formatProductPrice(order.seller_subtotal_amount) ||
                                `BDT ${order.seller_subtotal_amount}`}
                            </p>
                          </div>
                          <Button
                            variant="secondary"
                            to={`/marketplace/seller/orders/${order.id}`}
                          >
                            Manage Order
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {(hasPrevious || hasNext) && (
                  <nav
                    className="hb-seller-orders__pagination"
                    aria-label="Seller order pagination"
                  >
                    <Button
                      variant="secondary"
                      disabled={!hasPrevious}
                      onClick={() =>
                        setOffset((prev) => Math.max(0, prev - PAGE_SIZE))
                      }
                    >
                      Previous
                    </Button>
                    <span className="hb-mono hb-seller-orders__count">
                      Showing {offset + 1}–{offset + orders.length} of{' '}
                      {totalOrders}
                    </span>
                    <Button
                      variant="secondary"
                      disabled={!hasNext}
                      onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                    >
                      Next
                    </Button>
                  </nav>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
