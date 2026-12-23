import { useCallback, useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { fetchAdminOrders, fetchAdminSellersSummary } from '../services/adminService.js';
import {
  ORDER_STATUS_FILTERS,
  formatOrderDate,
  getOrderStatusBadgeClass,
} from '../services/orderService.js';
import {
  formatProductPrice,
  parsePositiveProductId,
} from '../services/productService.js';
import './AdminOrdersPage.css';

const PAGE_SIZE = 10;

export default function AdminOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [sellerIdInput, setSellerIdInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [appliedSellerId, setAppliedSellerId] = useState('');
  const [filterError, setFilterError] = useState('');
  const [offset, setOffset] = useState(0);

  const [orders, setOrders] = useState([]);
  const [sellers, setSellers] = useState([]);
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
    fetchAdminSellersSummary({ signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted) setSellers(rows);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');

    fetchAdminOrders({
      order_status: statusFilter,
      seller_id: appliedSellerId || undefined,
      q: appliedQuery,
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
        setErrorMessage(error?.message || 'Unable to load orders.');
        setStatus('error');
      });

    return () => controller.abort();
  }, [statusFilter, appliedQuery, appliedSellerId, offset, reloadCount]);

  const handleStatusChange = useCallback((nextStatus) => {
    setFilterError('');
    setStatusFilter(nextStatus);
    setOffset(0);
  }, []);

  function handleSearchSubmit(event) {
    event.preventDefault();
    const trimmedSeller = sellerIdInput.trim();
    if (trimmedSeller && !parsePositiveProductId(trimmedSeller)) {
      setFilterError('Seller ID must be a positive whole number.');
      return;
    }

    setFilterError('');
    setAppliedQuery(searchInput.trim());
    setAppliedSellerId(trimmedSeller);
    setOffset(0);
  }

  function handleClearFilters() {
    setSearchInput('');
    setSellerIdInput('');
    setAppliedQuery('');
    setAppliedSellerId('');
    setFilterError('');
    setStatusFilter('ALL');
    setOffset(0);
  }

  const handleRetry = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  const totalOrders = Number(pagination?.total || 0);
  const hasPrevious = offset > 0;
  const hasNext = offset + orders.length < totalOrders;
  const hasActiveFilters =
    statusFilter !== 'ALL' || Boolean(appliedQuery) || Boolean(appliedSellerId);

  return (
    <section className="hb-admin-orders" aria-labelledby="admin-orders-heading">
      <div className="hb-admin-orders__container">
        <header className="hb-admin-orders__header">
          <div>
            <p className="hb-eyebrow hb-admin-orders__eyebrow">
              Marketplace Administration · Role: ADMIN
            </p>
            <h1 id="admin-orders-heading" className="hb-h1 hb-admin-orders__title">
              Order Management
            </h1>
            <p className="hb-prose hb-admin-orders__subtitle">
              Inspect customer orders across single- and multi-seller carts,
              filter by fulfilment status or seller ID, and manage order
              lifecycle states.
            </p>
          </div>
          <Button variant="secondary" to="/admin">
            Admin Overview
          </Button>
        </header>

        <div className="hb-admin-orders__toolbar">
          <div className="hb-admin-orders__tabs-row">
            <div
              className="hb-admin-orders__tabs"
              role="group"
              aria-label="Filter orders by status"
            >
              {ORDER_STATUS_FILTERS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`hb-admin-orders__tab${
                    statusFilter === option.value
                      ? ' hb-admin-orders__tab--active'
                      : ''
                  }`}
                  onClick={() => handleStatusChange(option.value)}
                  aria-pressed={statusFilter === option.value}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {status === 'ready' && (
              <p className="hb-mono hb-admin-orders__count">
                {totalOrders} {totalOrders === 1 ? 'order' : 'orders'}
              </p>
            )}
          </div>

          <form
            className="hb-admin-orders__search"
            onSubmit={handleSearchSubmit}
            noValidate
          >
            <div className="hb-admin-orders__field hb-admin-orders__field--grow">
              <label
                htmlFor="admin-order-search"
                className="hb-mono hb-admin-orders__label"
              >
                Search (order #, recipient, or phone)
              </label>
              <input
                id="admin-order-search"
                type="search"
                maxLength={100}
                className="hb-admin-orders__input"
                placeholder="HB-2026..., recipient name, or phone…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <div className="hb-admin-orders__field hb-admin-orders__field--seller">
              <label
                htmlFor="admin-order-seller-id"
                className="hb-mono hb-admin-orders__label"
              >
                Seller (optional)
              </label>
              <select
                id="admin-order-seller-id"
                className="hb-admin-orders__input"
                value={sellerIdInput}
                onChange={(e) => {
                  const next = e.target.value;
                  setSellerIdInput(next);
                  setAppliedSellerId(next);
                  setOffset(0);
                }}
              >
                <option value="">All Sellers</option>
                {sellers.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.shop_name}
                  </option>
                ))}
              </select>
            </div>

            <Button type="submit" variant="brand">
              Apply Filters
            </Button>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleClearFilters}
              >
                Clear
              </Button>
            )}
          </form>

          {filterError && (
            <p className="hb-admin-orders__filter-error" role="alert">
              {filterError}
            </p>
          )}
        </div>

        {status === 'loading' && (
          <div className="hb-admin-orders__state" role="status" aria-live="polite">
            <h2 className="hb-h3 hb-admin-orders__state-title">
              Loading orders…
            </h2>
            <p className="hb-prose hb-admin-orders__state-text">
              Retrieving marketplace orders from the server.
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-admin-orders__state" role="alert">
            <h2 className="hb-h3 hb-admin-orders__state-title">
              Unable to load orders
            </h2>
            <p className="hb-prose hb-admin-orders__state-text">
              {errorMessage}
            </p>
            <Button variant="primary" onClick={handleRetry}>
              Retry
            </Button>
          </div>
        )}

        {status === 'ready' && orders.length === 0 && (
          <div className="hb-admin-orders__state">
            <Package size={24} strokeWidth={1.5} aria-hidden="true" />
            <h2 className="hb-h3 hb-admin-orders__state-title">
              {hasActiveFilters
                ? 'No matching orders found'
                : 'No marketplace orders yet'}
            </h2>
            <p className="hb-prose hb-admin-orders__state-text">
              {hasActiveFilters
                ? 'No orders matched your current status, search, or seller ID filters.'
                : 'Customer orders placed through marketplace checkout will appear here.'}
            </p>
            {hasActiveFilters && (
              <Button variant="secondary" onClick={handleClearFilters}>
                Reset Filters
              </Button>
            )}
          </div>
        )}

        {status === 'ready' && orders.length > 0 && (
          <>
            <ul className="hb-admin-orders__list">
              {orders.map((order) => {
                const sellerCount = Number(order.seller_count || 0);
                return (
                  <li key={order.id} className="hb-admin-order-card">
                    <div className="hb-admin-order-card__main">
                      <div className="hb-admin-order-card__top">
                        <p className="hb-admin-order-card__number">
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
                          <span className="hb-admin-order-card__multi">
                            Multi-seller ({sellerCount})
                          </span>
                        )}
                      </div>
                      <p className="hb-admin-order-card__meta">
                        <span>Placed {formatOrderDate(order.placed_at)}</span>
                        {order.buyer_name && (
                          <span>Buyer: {order.buyer_name}</span>
                        )}
                        <span>
                          {order.item_count}{' '}
                          {order.item_count === 1 ? 'item' : 'items'} (
                          {order.total_quantity} qty)
                        </span>
                        <span>
                          {sellerCount}{' '}
                          {sellerCount === 1 ? 'seller' : 'sellers'}
                        </span>
                      </p>
                    </div>

                    <div className="hb-admin-order-card__side">
                      <p className="hb-admin-order-card__total">
                        {formatProductPrice(order.total_amount) ||
                          `BDT ${order.total_amount}`}
                      </p>
                      <Button variant="secondary" to={`/admin/orders/${order.id}`}>
                        Inspect Order
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>

            {(hasPrevious || hasNext) && (
              <nav
                className="hb-admin-orders__pagination"
                aria-label="Admin order pagination"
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
                <span className="hb-mono hb-admin-orders__count">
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
