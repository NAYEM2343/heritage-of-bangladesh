import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { Package } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import ArchivalSpotlightCard from '../components/motion/ArchivalSpotlightCard.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { addCartItem } from '../services/cartService.js';
import { fetchMySellerApplication } from '../services/sellerService.js';
import {
  PRODUCT_SORT_OPTIONS,
  fetchProductCategories,
  fetchProducts,
  formatProductPrice,
  parsePositiveProductId,
} from '../services/productService.js';
import './MarketplacePage.css';

const PAGE_SIZE = 24;

function ProductCard({ product, isAuthenticated, isAuthLoading, isOwnListing, returnTo }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [cartFeedback, setCartFeedback] = useState('');
  const [cartError, setCartError] = useState('');
  const priceLabel = formatProductPrice(product.price);
  const showImage = Boolean(product.primaryImageUrl) && !imgFailed;
  const isOutOfStock =
    product.stockQuantity !== null && product.stockQuantity <= 0;
  const originParts = [product.districtName, product.divisionName].filter(
    Boolean
  );
  const originLabel =
    originParts.length === 2 &&
    originParts[0].toLowerCase() === originParts[1].toLowerCase()
      ? originParts[0]
      : originParts.join(', ');

  async function handleAddToCart() {
    if (isAdding || isOutOfStock || isOwnListing) return;
    setIsAdding(true);
    setCartFeedback('');
    setCartError('');
    try {
      await addCartItem(product.id, 1);
      setCartFeedback('Added to cart.');
    } catch (error) {
      setCartError(error?.message || 'Unable to add item to cart.');
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <ArchivalSpotlightCard className="hb-product-card">
      <Link
        to={`/marketplace/${product.slug}`}
        className="hb-product-card__media-link"
        aria-label={product.title}
      >
        {showImage ? (
          <img
            src={product.primaryImageUrl}
            alt={product.title}
            className="hb-product-card__image"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="hb-product-card__placeholder" aria-hidden="true">
            <Package size={24} />
            <span className="hb-mono">No image provided</span>
          </div>
        )}
      </Link>

      <div className="hb-product-card__body">
        {product.categoryName && (
          <p className="hb-eyebrow hb-product-card__category">
            {product.categoryName}
          </p>
        )}

        <h2 className="hb-h3 hb-product-card__title">
          <Link
            to={`/marketplace/${product.slug}`}
            className="hb-product-card__title-link"
          >
            {product.title}
          </Link>
        </h2>

        {(product.shopName || originLabel) && (
          <p className="hb-product-card__origin">
            {[product.shopName, originLabel].filter(Boolean).join(' · ')}
          </p>
        )}

        <div className="hb-product-card__footer">
          {priceLabel && (
            <p className="hb-product-card__price">{priceLabel}</p>
          )}
          {product.stockQuantity !== null && (
            <span
              className={`hb-mono hb-product-card__stock${
                product.stockQuantity === 0
                  ? ' hb-product-card__stock--out'
                  : ''
              }`}
            >
              {product.stockQuantity > 0
                ? `In stock (${product.stockQuantity})`
                : 'Out of stock'}
            </span>
          )}
        </div>

        <div className="hb-product-card__actions">
          {isOwnListing ? (
            <Button type="button" variant="secondary" disabled>
              Your Listing
            </Button>
          ) : isOutOfStock ? (
            <Button type="button" variant="secondary" disabled>
              Out of stock
            </Button>
          ) : isAuthLoading ? (
            <Button type="button" variant="brand" disabled>
              Checking session…
            </Button>
          ) : isAuthenticated ? (
            <Button
              type="button"
              variant="brand"
              disabled={isAdding}
              onClick={handleAddToCart}
            >
              {isAdding ? 'Adding…' : 'Add to Cart'}
            </Button>
          ) : (
            <Button
              variant="brand"
              to="/login"
              state={{ from: returnTo }}
            >
              Sign in to Add
            </Button>
          )}
        </div>

        {cartFeedback && (
          <p className="hb-product-card__feedback" role="status">
            <span>{cartFeedback}</span>{' '}
            <Link to="/cart" className="hb-product-card__cart-link">
              View Cart
            </Link>
          </p>
        )}

        {cartError && (
          <p className="hb-product-card__error" role="alert">
            {cartError}
          </p>
        )}
      </div>
    </ArchivalSpotlightCard>
  );
}

export default function MarketplacePage() {
  const { isAuthenticated, isLoading: isAuthLoading, hasRole } = useAuth();
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQuery = searchParams.get('q') || '';
  const urlCategoryRaw = searchParams.get('category') || searchParams.get('category_id') || '';
  const urlCategory = urlCategoryRaw.trim().toLowerCase() === 'all' ? '' : urlCategoryRaw.trim();
  const urlSortRaw = searchParams.get('sort') || 'newest';
  const urlSort = PRODUCT_SORT_OPTIONS.some((opt) => opt.value === urlSortRaw)
    ? urlSortRaw
    : 'newest';
  const urlPage = parsePositiveProductId(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [categories, setCategories] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [ownSellerId, setOwnSellerId] = useState(null);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  const isSeller = isAuthenticated && hasRole('SELLER');

  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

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
    const controller = new AbortController();
    fetchProductCategories({ signal: controller.signal })
      .then((list) => {
        if (!controller.signal.aborted) {
          setCategories(list);
          setCategoriesLoaded(true);
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setCategories([]);
          setCategoriesLoaded(true);
        }
      });
    return () => controller.abort();
  }, [reloadCount]);

  const resolvedCategoryId = useMemo(() => {
    if (!urlCategory) return undefined;
    const normalized = urlCategory.trim().toLowerCase();
    const numericId = parsePositiveProductId(normalized);
    if (numericId) return numericId;
    const matched = categories.find(
      (cat) => cat.slug && cat.slug.toLowerCase() === normalized
    );
    return matched?.id;
  }, [urlCategory, categories]);

  const updateParams = useCallback(
    (updates) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, val] of Object.entries(updates)) {
            if (val === undefined || val === null || val === '') {
              next.delete(key);
            } else {
              next.set(key, String(val));
            }
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // Debounce live search typing into URL param `q`
  useEffect(() => {
    if (searchInput.trim() === urlQuery.trim()) return undefined;
    const timer = setTimeout(() => {
      updateParams({ q: searchInput.trim() || null, page: null });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, urlQuery, updateParams]);

  useEffect(() => {
    if (urlCategory && !parsePositiveProductId(urlCategory) && !categoriesLoaded) {
      return undefined;
    }

    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');

    const offset = (urlPage - 1) * PAGE_SIZE;

    fetchProducts({
      categoryId: resolvedCategoryId,
      q: urlQuery,
      sort: urlSort,
      limit: PAGE_SIZE,
      offset,
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setProducts(result.products);
        setTotal(result.pagination.total);
        setStatus('ready');
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setProducts([]);
        setTotal(0);
        setErrorMessage(
          error?.message || 'Unable to load marketplace products.'
        );
        setStatus('error');
      });

    return () => controller.abort();
  }, [resolvedCategoryId, urlCategory, urlQuery, urlSort, urlPage, reloadCount, categoriesLoaded]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasActiveFilters = Boolean(urlQuery.trim() || urlCategory);

  function handleSearchSubmit(event) {
    event.preventDefault();
    updateParams({ q: searchInput.trim() || null, page: null });
  }

  function handleClearFilters() {
    setSearchInput('');
    updateParams({ q: null, category: null, category_id: null, sort: null, page: null });
  }

  return (
    <section
      className="hb-marketplace"
      aria-labelledby="marketplace-heading"
    >
      <div className="hb-marketplace__container">
        <header className="hb-marketplace__header">
          <p className="hb-eyebrow hb-marketplace__eyebrow">
            Regional Artisan Marketplace
          </p>
          <h1 id="marketplace-heading" className="hb-h1 hb-marketplace__title">
            Crafts &amp; Regional Specialties
          </h1>
          <p className="hb-bn hb-marketplace__bn" lang="bn">
            আঞ্চলিক কারুশিল্প ও ঐতিহ্যবাহী পণ্য
          </p>
          <p className="hb-lead hb-prose hb-marketplace__lead">
            Explore published regional goods, textiles, handicrafts, and
            traditional specialties offered by verified sellers across
            Bangladesh’s 64 districts.
          </p>
          <div className="hb-marketplace__seller-cta">
            {isAuthenticated && (
              <>
                <Button variant="primary" to="/cart">
                  Shopping Cart
                </Button>
                <Button variant="secondary" to="/orders">
                  My Orders
                </Button>
              </>
            )}
            {hasRole('SELLER') && (
              <Button variant="brand" to="/marketplace/seller">
                Seller Dashboard
              </Button>
            )}
            <Button variant="secondary" to="/marketplace/sell">
              {hasRole('SELLER') ? 'Seller Status' : 'Become a Verified Seller'}
            </Button>
          </div>
        </header>

        <div className="hb-marketplace__controls">
          <div className="hb-marketplace__top-row">
            <form
              className="hb-marketplace__search-form"
              onSubmit={handleSearchSubmit}
              role="search"
              aria-label="Search marketplace products"
            >
              <label htmlFor="marketplace-search" className="hb-sr-only">
                Search products
              </label>
              <input
                id="marketplace-search"
                type="search"
                className="hb-marketplace__search-input"
                placeholder="Search by product name, description, or shop…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                maxLength={100}
              />
              <Button type="submit" variant="brand">
                Search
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

            <div className="hb-marketplace__sort-group">
              <label
                htmlFor="marketplace-sort"
                className="hb-mono hb-marketplace__sort-label"
              >
                Sort:
              </label>
              <select
                id="marketplace-sort"
                className="hb-marketplace__select"
                value={urlSort}
                onChange={(e) =>
                  updateParams({
                    sort: e.target.value === 'newest' ? null : e.target.value,
                    page: null,
                  })
                }
              >
                {PRODUCT_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {categories.length > 0 && (
            <div
              className="hb-marketplace__categories"
              role="group"
              aria-label="Filter by product category"
            >
              <button
                type="button"
                className={`hb-marketplace__cat-btn${
                  !urlCategory ? ' hb-marketplace__cat-btn--active' : ''
                }`}
                onClick={() => updateParams({ category: null, category_id: null, page: null })}
                aria-pressed={!urlCategory}
              >
                All Categories
                {categories.reduce((sum, c) => sum + (c.publishedCount || 0), 0) > 0
                  ? ` (${categories.reduce((sum, c) => sum + (c.publishedCount || 0), 0)})`
                  : ''}
              </button>
              {categories.map((cat) => {
                const catKey = cat.slug || String(cat.id);
                const isSelected =
                  Boolean(urlCategory) &&
                  (urlCategory.toLowerCase() === catKey.toLowerCase() ||
                    String(cat.id) === urlCategory);

                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`hb-marketplace__cat-btn${
                      isSelected ? ' hb-marketplace__cat-btn--active' : ''
                    }`}
                    onClick={() =>
                      updateParams({ category: catKey, page: null })
                    }
                    aria-pressed={isSelected}
                  >
                    {cat.name}
                    {cat.publishedCount > 0 ? ` (${cat.publishedCount})` : ''}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="hb-marketplace__meta-bar">
          <p className="hb-mono hb-marketplace__count">
            {status === 'loading'
              ? 'Loading published listings…'
              : total === 0
              ? '0 published listings'
              : `Showing ${(urlPage - 1) * PAGE_SIZE + 1}–${Math.min(
                  urlPage * PAGE_SIZE,
                  total
                )} of ${total} published product${total === 1 ? '' : 's'}`}
          </p>
        </div>

        {status === 'loading' && (
          <div className="hb-marketplace__state" role="status" aria-live="polite">
            <div className="hb-marketplace__loading-row">
              <span className="hb-marketplace__spinner" aria-hidden="true" />
              <p className="hb-lead hb-marketplace__state-text">
                Loading marketplace products…
              </p>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-marketplace__state" role="alert">
            <h2 className="hb-h2 hb-marketplace__state-title">
              Unable to load marketplace
            </h2>
            <p className="hb-prose hb-marketplace__state-text">
              {errorMessage}
            </p>
            <Button
              type="button"
              variant="brand"
              onClick={() => setReloadCount((c) => c + 1)}
            >
              Retry
            </Button>
          </div>
        )}

        {status === 'ready' && products.length === 0 && (
          <div className="hb-marketplace__state" role="status">
            <h2 className="hb-h2 hb-marketplace__state-title">
              {hasActiveFilters
                ? 'No matching products found'
                : 'No products published yet'}
            </h2>
            <p className="hb-prose hb-marketplace__state-text">
              {hasActiveFilters
                ? 'No published marketplace items matched your current search or category filter.'
                : 'There are currently no published products from approved regional sellers in the storefront.'}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleClearFilters}
              >
                Clear filters
              </Button>
            )}
          </div>
        )}

        {status === 'ready' && products.length > 0 && (
          <>
            <div className="hb-marketplace__grid">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isAuthenticated={isAuthenticated}
                  isAuthLoading={isAuthLoading}
                  isOwnListing={Boolean(ownSellerId && product.sellerId === ownSellerId)}
                  returnTo={returnTo}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                className="hb-marketplace__pagination"
                aria-label="Marketplace pagination"
              >
                <p className="hb-mono hb-marketplace__page-info">
                  Page {urlPage} of {totalPages}
                </p>
                <div className="hb-marketplace__page-actions">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={urlPage <= 1}
                    onClick={() =>
                      updateParams({
                        page: urlPage - 1 <= 1 ? null : urlPage - 1,
                      })
                    }
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={urlPage >= totalPages}
                    onClick={() => updateParams({ page: urlPage + 1 })}
                  >
                    Next
                  </Button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
