import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { ArrowLeft, Package } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import PageMeta from '../components/common/PageMeta.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { addCartItem } from '../services/cartService.js';
import { fetchMySellerApplication } from '../services/sellerService.js';
import {
  fetchProductBySlug,
  formatProductPrice,
  parseProductSlug,
} from '../services/productService.js';
import './ProductDetailPage.css';

export default function ProductDetailPage() {
  const { productSlug } = useParams();
  const location = useLocation();
  const { isAuthenticated, isLoading: isAuthLoading, hasRole } = useAuth();
  const isSeller = isAuthenticated && hasRole('SELLER');
  const validSlug = parseProductSlug(productSlug);
  const returnTo = `${location.pathname}${location.search}`;

  const [product, setProduct] = useState(null);
  const [ownSellerId, setOwnSellerId] = useState(null);
  const [status, setStatus] = useState(validSlug ? 'loading' : 'not_found');
  const [errorMessage, setErrorMessage] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const [reloadCount, setReloadCount] = useState(0);
  const [quantity, setQuantity] = useState('1');
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [cartFeedback, setCartFeedback] = useState('');
  const [cartError, setCartError] = useState('');

  useEffect(() => {
    if (!isSeller) {
      setOwnSellerId(null);
      return undefined;
    }
    const controller = new AbortController();
    fetchMySellerApplication({ signal: controller.signal })
      .then((app) => {
        if (!controller.signal.aborted) {
          setOwnSellerId(app?.seller_id ? Number(app.seller_id) : null);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setOwnSellerId(null);
        }
      });
    return () => controller.abort();
  }, [isSeller]);

  useEffect(() => {
    if (!validSlug) {
      setProduct(null);
      setStatus('not_found');
      return undefined;
    }

    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');
    setActiveImageIndex(0);
    setFailedImages({});
    setQuantity('1');
    setCartFeedback('');
    setCartError('');

    fetchProductBySlug(validSlug, { signal: controller.signal })
      .then((detail) => {
        if (controller.signal.aborted) return;
        setProduct(detail);
        setStatus('ready');
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        setProduct(null);
        setErrorMessage(error?.message || 'Unable to load product details.');
        setStatus(
          error?.status === 404 || error?.status === 400 ? 'not_found' : 'error'
        );
      });

    return () => controller.abort();
  }, [validSlug, reloadCount]);

  const handleRetry = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  const galleryImages = product?.images?.length
    ? product.images
    : product?.primaryImageUrl
    ? [{ id: 'primary', imageUrl: product.primaryImageUrl, isPrimary: true }]
    : [];

  const activeImage = galleryImages[activeImageIndex] || null;
  const showActiveImage =
    Boolean(activeImage?.imageUrl) && !failedImages[activeImage.imageUrl];

  const priceLabel = product ? formatProductPrice(product.price) : null;
  const isOutOfStock =
    product?.stockQuantity !== null &&
    product?.stockQuantity !== undefined &&
    product.stockQuantity <= 0;

  const isOwnListing = Boolean(
    ownSellerId && product?.sellerId && ownSellerId === product.sellerId
  );

  async function handleAddToCart(event) {
    event.preventDefault();
    if (!product || isAddingToCart || isOutOfStock || isOwnListing) return;

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setCartError('Please enter a valid whole-number quantity of at least 1.');
      setCartFeedback('');
      return;
    }

    if (
      product.stockQuantity !== null &&
      product.stockQuantity !== undefined &&
      parsedQty > product.stockQuantity
    ) {
      setCartError(`Only ${product.stockQuantity} available in stock.`);
      setCartFeedback('');
      return;
    }

    setIsAddingToCart(true);
    setCartError('');
    setCartFeedback('');

    try {
      await addCartItem(product.id, parsedQty);
      setCartFeedback(
        parsedQty === 1
          ? 'Added 1 item to your shopping cart.'
          : `Added ${parsedQty} items to your shopping cart.`
      );
    } catch (error) {
      setCartError(error?.message || 'Unable to add item to cart.');
    } finally {
      setIsAddingToCart(false);
    }
  }

  const locationParts = product
    ? [product.districtName, product.divisionName].filter(Boolean)
    : [];
  const locationLabel =
    locationParts.length === 2 &&
    locationParts[0].toLowerCase() === locationParts[1].toLowerCase()
      ? locationParts[0]
      : locationParts.join(', ');

  return (
    <section
      className="hb-product-detail"
      aria-label="Marketplace product detail"
    >
      {status === 'ready' && product && (
        <PageMeta
          title={product.title}
          description={
            product.description ? product.description.slice(0, 155) : undefined
          }
          ogType="product"
        />
      )}
      {status === 'not_found' && (
        <PageMeta title="Product Not Found" noIndex />
      )}
      {status === 'error' && (
        <PageMeta title="Unable to Load Product" noIndex />
      )}
      <div className="hb-product-detail__container">
        <nav className="hb-product-detail__nav" aria-label="Breadcrumb">
          <Link className="hb-product-detail__back" to="/marketplace">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Marketplace</span>
          </Link>
        </nav>

        {status === 'loading' && (
          <div
            className="hb-product-detail__state"
            role="status"
            aria-live="polite"
          >
            <p className="hb-mono hb-product-detail__eyebrow">
              PRODUCT ENTRY · LOADING
            </p>
            <div className="hb-product-detail__loading-row">
              <span
                className="hb-product-detail__spinner"
                aria-hidden="true"
              />
              <p className="hb-lead hb-product-detail__state-message">
                Loading product details…
              </p>
            </div>
          </div>
        )}

        {status === 'not_found' && (
          <div className="hb-product-detail__state" role="status">
            <p className="hb-mono hb-product-detail__eyebrow">
              PRODUCT ENTRY · NOT FOUND
            </p>
            <h1 className="hb-h1 hb-product-detail__state-title">
              Product not found
            </h1>
            <p className="hb-lead hb-prose hb-product-detail__state-message">
              {validSlug
                ? 'No published marketplace product matches this address.'
                : 'The requested product identifier is not valid.'}
            </p>
            <Button variant="primary" to="/marketplace">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Return to Marketplace</span>
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-product-detail__state" role="alert">
            <p className="hb-mono hb-product-detail__eyebrow">
              PRODUCT ENTRY · ERROR
            </p>
            <h1 className="hb-h1 hb-product-detail__state-title">
              Unable to load product
            </h1>
            <p className="hb-lead hb-prose hb-product-detail__state-message">
              {errorMessage}
            </p>
            <Button type="button" variant="brand" onClick={handleRetry}>
              Retry
            </Button>
          </div>
        )}

        {status === 'ready' && product && (
          <div className="hb-product-detail__layout">
            <div className="hb-product-detail__gallery">
              <div className="hb-product-detail__main-frame">
                {showActiveImage ? (
                  <img
                    src={activeImage.imageUrl}
                    alt={product.title}
                    className="hb-product-detail__main-image"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [activeImage.imageUrl]: true,
                      }))
                    }
                  />
                ) : (
                  <div
                    className="hb-product-detail__placeholder"
                    aria-hidden="true"
                  >
                    <Package size={32} />
                    <span className="hb-mono">No product image provided</span>
                  </div>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div
                  className="hb-product-detail__thumbs"
                  role="group"
                  aria-label="Product image gallery thumbnails"
                >
                  {galleryImages.map((img, index) => (
                    <button
                      key={img.id ?? img.imageUrl}
                      type="button"
                      className={`hb-product-detail__thumb-btn${
                        index === activeImageIndex
                          ? ' hb-product-detail__thumb-btn--active'
                          : ''
                      }`}
                      onClick={() => setActiveImageIndex(index)}
                      aria-label={`View image ${index + 1} of ${galleryImages.length}`}
                      aria-pressed={index === activeImageIndex}
                    >
                      <img
                        src={img.imageUrl}
                        alt=""
                        className="hb-product-detail__thumb-img"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hb-product-detail__info">
              {product.categoryName && (
                <p className="hb-eyebrow hb-product-detail__eyebrow">
                  {product.categoryName}
                </p>
              )}

              <h1 className="hb-h1 hb-product-detail__title">
                {product.title}
              </h1>

              {locationLabel && (
                <p className="hb-prose hb-product-detail__location">
                  Origin: {locationLabel}
                </p>
              )}

              {(priceLabel || product.stockQuantity !== null) && (
                <div className="hb-product-detail__price-row">
                  {priceLabel && (
                    <p className="hb-product-detail__price">{priceLabel}</p>
                  )}
                  {product.stockQuantity !== null && (
                    <span
                      className={`hb-mono hb-product-detail__stock${
                        product.stockQuantity === 0
                          ? ' hb-product-detail__stock--out'
                          : ''
                      }`}
                    >
                      {product.stockQuantity > 0
                        ? `In stock · ${product.stockQuantity} available`
                        : 'Out of stock'}
                    </span>
                  )}
                </div>
              )}

              <div className="hb-product-detail__purchase">
                {isOwnListing ? (
                  <Button type="button" variant="secondary" disabled>
                    Your Listing
                  </Button>
                ) : isOutOfStock ? (
                  <Button type="button" variant="secondary" disabled>
                    Currently Out of Stock
                  </Button>
                ) : isAuthLoading ? (
                  <Button type="button" variant="brand" disabled>
                    Checking session…
                  </Button>
                ) : isAuthenticated ? (
                  <form
                    className="hb-product-detail__cart-form"
                    onSubmit={handleAddToCart}
                    noValidate
                  >
                    <div className="hb-product-detail__qty-field">
                      <label
                        htmlFor="product-detail-qty"
                        className="hb-mono hb-product-detail__qty-label"
                      >
                        Quantity
                      </label>
                      <input
                        id="product-detail-qty"
                        type="number"
                        min={1}
                        max={
                          product.stockQuantity > 0
                            ? product.stockQuantity
                            : undefined
                        }
                        step={1}
                        value={quantity}
                        onChange={(event) => setQuantity(event.target.value)}
                        disabled={isAddingToCart}
                        className="hb-product-detail__qty-input"
                      />
                    </div>
                    <Button
                      type="submit"
                      variant="brand"
                      disabled={isAddingToCart}
                    >
                      {isAddingToCart ? 'Adding to Cart…' : 'Add to Cart'}
                    </Button>
                  </form>
                ) : (
                  <div className="hb-product-detail__signin-row">
                    <Button
                      variant="brand"
                      to="/login"
                      state={{ from: returnTo }}
                    >
                      Sign in to Add to Cart
                    </Button>
                    <p className="hb-product-detail__signin-hint">
                      Sign in with your account to add this item to your shopping cart.
                    </p>
                  </div>
                )}

                {cartFeedback && (
                  <div
                    className="hb-product-detail__cart-alert hb-product-detail__cart-alert--success"
                    role="status"
                  >
                    <span>{cartFeedback}</span>{' '}
                    <Link to="/cart" className="hb-product-detail__cart-link">
                      Go to Shopping Cart
                    </Link>
                  </div>
                )}

                {cartError && (
                  <div
                    className="hb-product-detail__cart-alert hb-product-detail__cart-alert--error"
                    role="alert"
                  >
                    {cartError}
                  </div>
                )}
              </div>

              {product.description && (
                <p className="hb-prose hb-product-detail__description">
                  {product.description}
                </p>
              )}

              {product.shopName && (
                <aside
                  className="hb-product-detail__seller"
                  aria-label="Seller information"
                >
                  <p className="hb-eyebrow hb-product-detail__eyebrow">
                    Verified Artisan Shop
                  </p>
                  <h2 className="hb-h3 hb-product-detail__seller-title">
                    {product.shopName}
                  </h2>
                  {product.sellerOriginDistrictName && (
                    <p className="hb-product-detail__seller-origin">
                      Based in {product.sellerOriginDistrictName}
                    </p>
                  )}
                  {product.sellerDescription && (
                    <p className="hb-prose hb-product-detail__seller-desc">
                      {product.sellerDescription}
                    </p>
                  )}
                </aside>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
