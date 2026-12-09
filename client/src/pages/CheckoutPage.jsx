import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { fetchCart } from '../services/cartService.js';
import { placeOrder } from '../services/orderService.js';
import { formatProductPrice } from '../services/productService.js';
import { fetchDistrictOptions } from '../services/sellerService.js';
import './CheckoutPage.css';

const PHONE_REGEX = /^[+0-9() -]{7,25}$/;

export default function CheckoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [districts, setDistricts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadCheckout = useCallback(
    (signal) => {
      setStatus('loading');
      setLoadError('');

      Promise.all([
        fetchCart({ signal }),
        fetchDistrictOptions({ signal }),
      ])
        .then(([cartData, districtList]) => {
          if (signal?.aborted) return;
          setCart(cartData);
          setDistricts(districtList);
          setRecipientName((prev) => prev || user?.full_name || '');
          setPhone((prev) => prev || user?.phone || '');
          setDistrictId((prev) =>
            prev || (user?.home_district_id ? String(user.home_district_id) : '')
          );
          setStatus('ready');
        })
        .catch((error) => {
          if (signal?.aborted || error?.name === 'AbortError') return;
          setLoadError(
            error?.message || 'Unable to load checkout details.'
          );
          setStatus('error');
        });
    },
    [user]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadCheckout(controller.signal);
    return () => controller.abort();
  }, [loadCheckout, reloadCount]);

  function validateForm() {
    const errors = {};
    const cleanName = recipientName.trim();
    const cleanPhone = phone.trim();
    const cleanAddr = addressLine.trim();
    const cleanPostal = postalCode.trim();

    if (cleanName.length < 2 || cleanName.length > 120) {
      errors.recipientName =
        'Recipient name must be between 2 and 120 characters.';
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      errors.phone =
        'Phone must be 7 to 25 characters containing digits or +()- spaces.';
    }
    if (!districtId) {
      errors.districtId = 'Please select a delivery district.';
    }
    if (cleanAddr.length < 5 || cleanAddr.length > 255) {
      errors.addressLine =
        'Delivery address must be between 5 and 255 characters.';
    }
    if (cleanPostal && (cleanPostal.length < 2 || cleanPostal.length > 20)) {
      errors.postalCode = 'Postal code must be between 2 and 20 characters.';
    }

    return {
      errors,
      payload: {
        recipient_name: cleanName,
        phone: cleanPhone,
        district_id: Number(districtId),
        address_line: cleanAddr,
        postal_code: cleanPostal || undefined,
      },
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const { errors, payload } = validateForm();
    setFieldErrors(errors);
    setSubmitError('');

    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const createdOrder = await placeOrder(payload);
      if (!createdOrder?.id) {
        setSubmitError('Order was submitted, but order details could not be opened automatically.');
        return;
      }
      setCart(null);
      navigate(`/orders/${createdOrder.id}`, {
        replace: true,
        state: { orderJustPlaced: true },
      });
    } catch (error) {
      setSubmitError(
        error?.message || 'Unable to place order. Please review your cart.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const items = cart?.items || [];
  const isCartEmpty = status === 'ready' && items.length === 0;
  const hasUnavailable = status === 'ready' && Boolean(cart?.has_unavailable_items);

  return (
    <section className="hb-checkout" aria-labelledby="checkout-heading">
      <div className="hb-checkout__container">
        <nav className="hb-checkout__nav" aria-label="Breadcrumb">
          <Link className="hb-checkout__back" to="/cart">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Cart</span>
          </Link>
        </nav>

        {status === 'loading' && (
          <div className="hb-checkout__card" role="status">
            Loading checkout and shipping options…
          </div>
        )}

        {status === 'error' && (
          <div className="hb-checkout__card" role="alert">
            <h1 id="checkout-heading" className="hb-h2 hb-checkout__title">
              Unable to load checkout
            </h1>
            <p className="hb-prose hb-checkout__subtitle">{loadError}</p>
            <Button
              type="button"
              variant="brand"
              onClick={() => setReloadCount((c) => c + 1)}
            >
              Retry
            </Button>
          </div>
        )}

        {isCartEmpty && (
          <div className="hb-checkout__card" role="status">
            <h1 id="checkout-heading" className="hb-h2 hb-checkout__title">
              Your cart is empty
            </h1>
            <p className="hb-prose hb-checkout__subtitle">
              Add published products to your cart before placing an order.
            </p>
            <Button variant="brand" to="/marketplace">
              Browse Marketplace
            </Button>
          </div>
        )}

        {hasUnavailable && !isCartEmpty && (
          <div className="hb-checkout__card" role="alert">
            <h1 id="checkout-heading" className="hb-h2 hb-checkout__title">
              Cart Items Require Attention
            </h1>
            <p className="hb-prose hb-checkout__subtitle">
              One or more items in your cart are unavailable or exceed current
              stock. Please return to your cart to update or remove them before
              placing an order.
            </p>
            <Button variant="brand" to="/cart">
              Return to Cart
            </Button>
          </div>
        )}

        {status === 'ready' && !isCartEmpty && !hasUnavailable && (
          <div className="hb-checkout__layout">
            <div className="hb-checkout__card">
              <p className="hb-eyebrow hb-checkout__eyebrow">
                Order Placement
              </p>
              <h1 id="checkout-heading" className="hb-h1 hb-checkout__title">
                Shipping Details
              </h1>
              <p className="hb-prose hb-checkout__subtitle">
                Enter your delivery address in Bangladesh. Totals and stock are
                verified on the server when your order is recorded.
              </p>

              {submitError && (
                <div className="hb-checkout__alert" role="alert">
                  {submitError}
                </div>
              )}

              <form
                className="hb-checkout__form"
                onSubmit={handleSubmit}
                noValidate
              >
                <div className="hb-checkout__field">
                  <label
                    htmlFor="checkout-recipient"
                    className="hb-checkout__label"
                  >
                    Recipient full name
                  </label>
                  <input
                    id="checkout-recipient"
                    type="text"
                    required
                    maxLength={120}
                    className="hb-checkout__input"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.recipientName && (
                    <p className="hb-checkout__error">
                      {fieldErrors.recipientName}
                    </p>
                  )}
                </div>

                <div className="hb-checkout__field">
                  <label htmlFor="checkout-phone" className="hb-checkout__label">
                    Phone number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    maxLength={25}
                    placeholder="+8801XXXXXXXXX"
                    className="hb-checkout__input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.phone && (
                    <p className="hb-checkout__error">{fieldErrors.phone}</p>
                  )}
                </div>

                <div className="hb-checkout__field">
                  <label
                    htmlFor="checkout-district"
                    className="hb-checkout__label"
                  >
                    Delivery district
                  </label>
                  <select
                    id="checkout-district"
                    required
                    className="hb-checkout__select"
                    value={districtId}
                    onChange={(e) => setDistrictId(e.target.value)}
                    disabled={isSubmitting || districts.length === 0}
                  >
                    <option value="">
                      {districts.length === 0
                        ? 'No districts available'
                        : 'Select district'}
                    </option>
                    {districts.map((dist) => (
                      <option key={dist.id} value={String(dist.id)}>
                        {dist.divisionName
                          ? `${dist.name} (${dist.divisionName})`
                          : dist.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.districtId && (
                    <p className="hb-checkout__error">
                      {fieldErrors.districtId}
                    </p>
                  )}
                </div>

                <div className="hb-checkout__field">
                  <label
                    htmlFor="checkout-address"
                    className="hb-checkout__label"
                  >
                    Street / area address
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    maxLength={255}
                    placeholder="House, road, area / village"
                    className="hb-checkout__input"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.addressLine && (
                    <p className="hb-checkout__error">
                      {fieldErrors.addressLine}
                    </p>
                  )}
                </div>

                <div className="hb-checkout__field">
                  <label
                    htmlFor="checkout-postal"
                    className="hb-checkout__label"
                  >
                    Postal code{' '}
                    <span className="hb-checkout__optional">(optional)</span>
                  </label>
                  <input
                    id="checkout-postal"
                    type="text"
                    maxLength={20}
                    className="hb-checkout__input"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.postalCode && (
                    <p className="hb-checkout__error">
                      {fieldErrors.postalCode}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="brand"
                  disabled={isSubmitting || districts.length === 0}
                >
                  {isSubmitting ? 'Placing order…' : 'Place Order'}
                </Button>
              </form>
            </div>

            <aside className="hb-checkout__card" aria-label="Order summary">
              <h2 className="hb-h2 hb-checkout__title">Order Summary</h2>

              <ul className="hb-checkout__summary-list">
                {items.map((item) => (
                  <li key={item.id} className="hb-checkout__summary-item">
                    <div>
                      <p className="hb-checkout__summary-name">{item.title}</p>
                      <p className="hb-checkout__summary-meta">
                        Qty: {item.quantity} × {formatProductPrice(item.unit_price)}
                      </p>
                    </div>
                    <span>{formatProductPrice(item.line_total)}</span>
                  </li>
                ))}
              </ul>

              <div className="hb-checkout__totals">
                <div className="hb-checkout__total-row">
                  <span>Subtotal</span>
                  <span>{formatProductPrice(cart.subtotal_amount)}</span>
                </div>
                <div className="hb-checkout__total-row">
                  <span>Shipping fee</span>
                  <span>BDT 0</span>
                </div>
                <div className="hb-checkout__total-row hb-checkout__total-row--final">
                  <span>Total</span>
                  <span>{formatProductPrice(cart.subtotal_amount)}</span>
                </div>
              </div>

              <p className="hb-checkout__note">
                Shipping is currently BDT 0. Placing an order creates a{' '}
                <code>PENDING</code> order and clears your cart; payment
                processing is handled in a separate phase.
              </p>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
