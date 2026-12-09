import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Package, ShoppingBag } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import {
  clearCart,
  fetchCart,
  removeCartItem,
  updateCartItemQuantity,
} from '../services/cartService.js';
import { formatProductPrice } from '../services/productService.js';
import './CartPage.css';

function describeAvailability(item) {
  if (item.is_available) {
    return `Available (${item.stock_quantity} in stock)`;
  }
  switch (item.availability_status) {
    case 'OUT_OF_STOCK':
      return 'Out of stock';
    case 'INSUFFICIENT_STOCK':
      return `Only ${item.stock_quantity} in stock`;
    case 'UNPUBLISHED':
      return 'No longer published';
    case 'SELLER_UNAVAILABLE':
      return 'Seller currently unavailable';
    default:
      return 'Unavailable';
  }
}

function canSetToAvailableStock(item) {
  return (
    Boolean(item) &&
    item.availability_status === 'INSUFFICIENT_STOCK' &&
    Number(item.stock_quantity) > 0 &&
    Number(item.quantity) > Number(item.stock_quantity)
  );
}

export default function CartPage() {
  const [cart, setCart] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyItemId, setBusyItemId] = useState(null);
  const [adjustingStockItemId, setAdjustingStockItemId] = useState(null);
  const [isClearing, setIsClearing] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const loadCart = useCallback((signal) => {
    setStatus('loading');
    setErrorMessage('');

    fetchCart({ signal })
      .then((data) => {
        if (signal?.aborted) return;
        setCart(data);
        setStatus('ready');
      })
      .catch((error) => {
        if (signal?.aborted || error?.name === 'AbortError') return;
        setErrorMessage(error?.message || 'Unable to load your shopping cart.');
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCart(controller.signal);
    return () => controller.abort();
  }, [loadCart, reloadCount]);

  async function handleQuantityChange(item, nextQty) {
    if (busyItemId || isClearing || nextQty < 1) return;
    setBusyItemId(item.id);
    setActionError('');

    try {
      const updated = await updateCartItemQuantity(item.id, nextQty);
      setCart(updated);
    } catch (error) {
      setActionError(
        error?.message || 'Unable to update item quantity.'
      );
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleSetToAvailableStock(item) {
    if (busyItemId || isClearing || !canSetToAvailableStock(item)) return;
    setBusyItemId(item.id);
    setAdjustingStockItemId(item.id);
    setActionError('');

    try {
      const updated = await updateCartItemQuantity(
        item.id,
        item.stock_quantity
      );
      setCart(updated);
    } catch (error) {
      setActionError(
        error?.message || 'Unable to update item quantity to available stock.'
      );
    } finally {
      setBusyItemId(null);
      setAdjustingStockItemId(null);
    }
  }

  async function handleRemove(itemId) {
    if (busyItemId || isClearing) return;
    setBusyItemId(itemId);
    setActionError('');

    try {
      const updated = await removeCartItem(itemId);
      setCart(updated);
    } catch (error) {
      setActionError(error?.message || 'Unable to remove cart item.');
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleClear() {
    if (isClearing || busyItemId) return;
    setIsClearing(true);
    setActionError('');

    try {
      const updated = await clearCart();
      setCart(updated);
    } catch (error) {
      setActionError(error?.message || 'Unable to clear cart.');
    } finally {
      setIsClearing(false);
    }
  }

  const items = cart?.items || [];
  const canProceedToCheckout =
    items.length > 0 && !cart?.has_unavailable_items;

  return (
    <section className="hb-cart-page" aria-labelledby="cart-heading">
      <div className="hb-cart-page__container">
        <nav className="hb-cart-page__nav" aria-label="Breadcrumb">
          <Link className="hb-cart-page__back" to="/marketplace">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Continue Shopping</span>
          </Link>
        </nav>

        <header className="hb-cart-page__header">
          <div>
            <p className="hb-eyebrow hb-cart-page__eyebrow">
              Marketplace Bag
            </p>
            <h1 id="cart-heading" className="hb-h1 hb-cart-page__title">
              Shopping Cart
            </h1>
          </div>

          {status === 'ready' && items.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleClear}
              disabled={isClearing || Boolean(busyItemId)}
            >
              {isClearing ? 'Clearing…' : 'Clear Cart'}
            </Button>
          )}
        </header>

        {actionError && (
          <div
            className="hb-cart-page__alert hb-cart-page__alert--error"
            role="alert"
          >
            {actionError}
          </div>
        )}

        {status === 'loading' && (
          <div className="hb-cart-page__state" role="status">
            Loading your shopping cart…
          </div>
        )}

        {status === 'error' && (
          <div className="hb-cart-page__state" role="alert">
            <h2 className="hb-h2 hb-cart-page__state-title">
              Unable to load cart
            </h2>
            <p className="hb-prose hb-cart-page__state-text">{errorMessage}</p>
            <Button
              type="button"
              variant="brand"
              onClick={() => setReloadCount((c) => c + 1)}
            >
              Retry
            </Button>
          </div>
        )}

        {status === 'ready' && items.length === 0 && (
          <div className="hb-cart-page__state" role="status">
            <h2 className="hb-h2 hb-cart-page__state-title">
              Your cart is empty
            </h2>
            <p className="hb-prose hb-cart-page__state-text">
              Explore regional crafts and artisan goods across Bangladesh to add
              items to your cart.
            </p>
            <Button variant="brand" to="/marketplace">
              <ShoppingBag size={16} aria-hidden="true" />
              <span>Browse Marketplace</span>
            </Button>
          </div>
        )}

        {status === 'ready' && items.length > 0 && (
          <>
            {cart.has_unavailable_items && (
              <div
                className="hb-cart-page__alert hb-cart-page__alert--warning"
                role="status"
              >
                One or more items in your cart are unavailable or exceed current
                stock. Adjust quantities or remove unavailable items before
                proceeding to checkout.
              </div>
            )}

            <div className="hb-cart-page__layout">
              <div className="hb-cart-items" role="list">
                {items.map((item) => {
                  const isBusy = busyItemId === item.id || isClearing;
                  const maxAllowed =
                    item.stock_quantity > 0 ? item.stock_quantity : item.quantity;

                  return (
                    <article
                      key={item.id}
                      className="hb-cart-item"
                      role="listitem"
                    >
                      <div className="hb-cart-item__thumb">
                        {item.primary_image_url ? (
                          <img
                            src={item.primary_image_url}
                            alt={item.title}
                            className="hb-cart-item__img"
                          />
                        ) : (
                          <Package size={24} aria-hidden="true" />
                        )}
                      </div>

                      <div className="hb-cart-item__info">
                        <h2 className="hb-h3 hb-cart-item__title">
                          <Link
                            to={`/marketplace/${item.slug}`}
                            className="hb-cart-item__title-link"
                          >
                            {item.title}
                          </Link>
                        </h2>
                        <p className="hb-cart-item__meta">
                          {item.shop_name} · Unit price:{' '}
                          {formatProductPrice(item.unit_price)}
                        </p>
                        <span
                          className={`hb-cart-item__status${
                            !item.is_available
                              ? ' hb-cart-item__status--unavailable'
                              : ''
                          }`}
                        >
                          {describeAvailability(item)}
                        </span>
                        {canSetToAvailableStock(item) && (
                          <button
                            type="button"
                            className="hb-cart-item__stock-action"
                            disabled={isBusy}
                            aria-label={`Set quantity of ${item.title} to available stock (${item.stock_quantity})`}
                            onClick={() => handleSetToAvailableStock(item)}
                          >
                            {adjustingStockItemId === item.id
                              ? 'Updating…'
                              : 'Set to available stock'}
                          </button>
                        )}
                      </div>

                      <div className="hb-cart-item__controls">
                        <div
                          className="hb-cart-qty"
                          role="group"
                          aria-label={`Quantity for ${item.title}`}
                        >
                          <button
                            type="button"
                            className="hb-cart-qty__btn"
                            aria-label={`Decrease quantity of ${item.title}`}
                            disabled={isBusy || item.quantity <= 1}
                            onClick={() =>
                              handleQuantityChange(item, item.quantity - 1)
                            }
                          >
                            −
                          </button>
                          <span className="hb-cart-qty__value">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="hb-cart-qty__btn"
                            aria-label={`Increase quantity of ${item.title}`}
                            disabled={
                              isBusy ||
                              !item.is_available ||
                              item.quantity >= maxAllowed
                            }
                            onClick={() =>
                              handleQuantityChange(item, item.quantity + 1)
                            }
                          >
                            +
                          </button>
                        </div>

                        <p className="hb-cart-item__line-total">
                          {formatProductPrice(item.line_total)}
                        </p>

                        <button
                          type="button"
                          className="hb-cart-item__remove"
                          disabled={isBusy}
                          onClick={() => handleRemove(item.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <aside className="hb-cart-summary" aria-label="Cart summary">
                <h2 className="hb-h2 hb-cart-summary__title">Cart Summary</h2>

                <div className="hb-cart-summary__row">
                  <span>Items ({cart.total_quantity})</span>
                  <span>{formatProductPrice(cart.subtotal_amount)}</span>
                </div>

                <div className="hb-cart-summary__row hb-cart-summary__total">
                  <span>Subtotal</span>
                  <span>{formatProductPrice(cart.subtotal_amount)}</span>
                </div>

                <div className="hb-cart-summary__actions">
                  {canProceedToCheckout ? (
                    <Button variant="brand" to="/checkout">
                      Proceed to Checkout
                    </Button>
                  ) : (
                    <Button type="button" variant="brand" disabled>
                      Proceed to Checkout
                    </Button>
                  )}
                  <Button variant="secondary" to="/orders">
                    View My Orders
                  </Button>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
