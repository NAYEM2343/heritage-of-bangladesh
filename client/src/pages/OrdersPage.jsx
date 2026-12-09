import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Package } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { fetchOrders } from '../services/orderService.js';
import { formatProductPrice } from '../services/productService.js';
import './OrdersPage.css';

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All Orders' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function formatOrderDate(value) {
  if (!value) return 'Date unavailable';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getStatusBadgeClass(status) {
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

export default function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [offset, setOffset] = useState(0);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, limit: PAGE_SIZE, offset: 0 });
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');

    fetchOrders({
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
        setErrorMessage(error?.message || 'Unable to load your orders.');
        setStatus('error');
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
    <section className="hb-orders-page" aria-label="Order history">
      <div className="hb-orders-page__container">
        <nav className="hb-orders-page__nav" aria-label="Breadcrumb">
          <Link to="/marketplace" className="hb-orders-page__back">
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Back to Marketplace</span>
          </Link>
        </nav>

        <header className="hb-orders-page__header">
          <div>
            <p className="hb-mono hb-orders-page__eyebrow">CUSTOMER ACCOUNT</p>
            <h1 className="hb-h1 hb-orders-page__title">Order History</h1>
          </div>
          <div className="hb-orders-page__header-actions">
            <Button variant="secondary" to="/cart">
              Shopping Cart
            </Button>
            <Button variant="primary" to="/marketplace">
              Browse Marketplace
            </Button>
          </div>
        </header>

        <div className="hb-orders-page__filters">
          <div
            className="hb-orders-page__filter-group"
            role="group"
            aria-label="Filter orders by status"
          >
            {STATUS_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`hb-orders-page__filter-btn${
                  statusFilter === option.value
                    ? ' hb-orders-page__filter-btn--active'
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
            <p className="hb-mono hb-orders-page__count">
              {totalOrders} {totalOrders === 1 ? 'order' : 'orders'}
            </p>
          )}
        </div>

        {status === 'loading' && (
          <div className="hb-orders-page__state" role="status" aria-live="polite">
            <h2 className="hb-h3 hb-orders-page__state-title">Loading orders…</h2>
            <p className="hb-prose hb-orders-page__state-text">
              Fetching your placed orders from the server.
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-orders-page__state" role="alert">
            <h2 className="hb-h3 hb-orders-page__state-title">
              Unable to load orders
            </h2>
            <p className="hb-prose hb-orders-page__state-text">{errorMessage}</p>
            <Button variant="primary" onClick={handleRetry}>
              Retry
            </Button>
          </div>
        )}

        {status === 'ready' && orders.length === 0 && (
          <div className="hb-orders-page__state">
            <Package size={24} strokeWidth={1.5} aria-hidden="true" />
            <h2 className="hb-h3 hb-orders-page__state-title">
              {statusFilter === 'ALL'
                ? 'No orders placed yet'
                : `No ${statusFilter.toLowerCase()} orders`}
            </h2>
            <p className="hb-prose hb-orders-page__state-text">
              {statusFilter === 'ALL'
                ? 'When you place an order from your shopping cart, it will appear here.'
                : 'No orders match the selected status filter.'}
            </p>
            {statusFilter === 'ALL' ? (
              <Button variant="primary" to="/marketplace">
                Explore Marketplace
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => handleFilterChange('ALL')}>
                Show All Orders
              </Button>
            )}
          </div>
        )}

        {status === 'ready' && orders.length > 0 && (
          <>
            <ul className="hb-orders-page__list">
              {orders.map((order) => {
                const locationLabel = [
                  order.shipping_district_name,
                  order.shipping_division_name,
                ]
                  .filter(Boolean)
                  .join(', ');

                return (
                  <li key={order.id} className="hb-order-card">
                    <div className="hb-order-card__main">
                      <div className="hb-order-card__top">
                        <p className="hb-order-card__number">{order.order_number}</p>
                        <span className={getStatusBadgeClass(order.order_status)}>
                          {order.order_status}
                        </span>
                      </div>
                      <p className="hb-order-card__meta">
                        <span>Placed {formatOrderDate(order.placed_at)}</span>
                        <span>
                          {order.total_quantity}{' '}
                          {order.total_quantity === 1 ? 'item' : 'items'}
                        </span>
                        {order.shipping_recipient_name && (
                          <span>Recipient: {order.shipping_recipient_name}</span>
                        )}
                        {locationLabel && <span>{locationLabel}</span>}
                      </p>
                    </div>

                    <div className="hb-order-card__side">
                      <p className="hb-order-card__total">
                        {formatProductPrice(order.total_amount) ||
                          `BDT ${order.total_amount}`}
                      </p>
                      <Button variant="secondary" to={`/orders/${order.id}`}>
                        View Details
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>

            {(hasPrevious || hasNext) && (
              <nav
                className="hb-orders-page__pagination"
                aria-label="Order history pagination"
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
                <span className="hb-mono hb-orders-page__count">
                  Showing {offset + 1}–{offset + orders.length} of {totalOrders}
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
      </div>
    </section>
  );
}
