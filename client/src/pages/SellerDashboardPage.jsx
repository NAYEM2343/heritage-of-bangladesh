import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Package, Plus } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { formatProductPrice } from '../services/productService.js';
import {
  fetchSellerProductsDashboard,
  publishSellerProduct,
  unpublishSellerProduct,
} from '../services/sellerService.js';
import './SellerDashboardPage.css';

export default function SellerDashboardPage() {
  const [seller, setSeller] = useState(null);
  const [counts, setCounts] = useState({ total: 0, published: 0, unpublished: 0 });
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [actionAlert, setActionAlert] = useState({ type: '', message: '' });
  const [busyProductId, setBusyProductId] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  const loadDashboard = useCallback((signal) => {
    setStatus('loading');
    setErrorMessage('');

    fetchSellerProductsDashboard({ signal })
      .then((data) => {
        if (signal?.aborted) return;
        setSeller(data.seller);
        setCounts(data.counts || { total: 0, published: 0, unpublished: 0 });
        setProducts(Array.isArray(data.products) ? data.products : []);
        setStatus('ready');
      })
      .catch((error) => {
        if (signal?.aborted || error?.name === 'AbortError') return;
        setErrorMessage(
          error?.message || 'Unable to load seller dashboard.'
        );
        setStatus(error?.status === 403 ? 'denied' : 'error');
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard, reloadCount]);

  async function handleTogglePublication(product) {
    if (busyProductId) return;
    setBusyProductId(product.id);
    setActionAlert({ type: '', message: '' });

    try {
      const result = product.is_published
        ? await unpublishSellerProduct(product.id)
        : await publishSellerProduct(product.id);
      setActionAlert({
        type: 'success',
        message:
          result?.message ||
          (product.is_published ? 'Product unpublished.' : 'Product published.'),
      });
      setReloadCount((c) => c + 1);
    } catch (error) {
      setActionAlert({
        type: 'error',
        message: error?.message || 'Failed to update publication status.',
      });
    } finally {
      setBusyProductId(null);
    }
  }

  return (
    <section
      className="hb-seller-dash"
      aria-labelledby="seller-dashboard-heading"
    >
      <div className="hb-seller-dash__container">
        <nav className="hb-seller-dash__nav" aria-label="Breadcrumb">
          <Link className="hb-seller-dash__back" to="/marketplace">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Marketplace</span>
          </Link>
        </nav>

        {status === 'loading' && (
          <div className="hb-seller-dash__state" role="status">
            Loading seller dashboard and products…
          </div>
        )}

        {status === 'denied' && (
          <div className="hb-seller-dash__state" role="alert">
            <p className="hb-eyebrow hb-seller-dash__eyebrow">
              HTTP 403 · Seller Approval Required
            </p>
            <h1 id="seller-dashboard-heading" className="hb-h2 hb-seller-dash__title">
              Seller Dashboard Unavailable
            </h1>
            <p className="hb-prose hb-seller-dash__subtitle">{errorMessage}</p>
            <div className="hb-seller-dash__header-actions">
              <Button variant="brand" to="/marketplace/sell">
                Check Seller Application
              </Button>
              <Button variant="secondary" to="/marketplace">
                Return to Marketplace
              </Button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-seller-dash__state" role="alert">
            <h1 id="seller-dashboard-heading" className="hb-h2 hb-seller-dash__title">
              Unable to load dashboard
            </h1>
            <p className="hb-prose hb-seller-dash__subtitle">{errorMessage}</p>
            <Button
              type="button"
              variant="brand"
              onClick={() => setReloadCount((c) => c + 1)}
            >
              Retry
            </Button>
          </div>
        )}

        {status === 'ready' && seller && (
          <>
            <header className="hb-seller-dash__header">
              <div>
                <p className="hb-eyebrow hb-seller-dash__eyebrow">
                  Approved Seller Workspace · {seller.verification_status}
                </p>
                <h1
                  id="seller-dashboard-heading"
                  className="hb-h1 hb-seller-dash__title"
                >
                  {seller.shop_name}
                </h1>
                <p className="hb-prose hb-seller-dash__subtitle">
                  Origin: {seller.origin_district_name},{' '}
                  {seller.origin_division_name}. Publication is
                  seller-controlled: new products start unpublished until you
                  explicitly publish them.
                </p>
              </div>

              <div className="hb-seller-dash__header-actions">
                <Button variant="brand" to="/marketplace/seller/products/new">
                  <Plus size={16} aria-hidden="true" />
                  <span>Add New Product</span>
                </Button>
                <Button variant="primary" to="/marketplace/seller/orders">
                  Manage Orders
                </Button>
                <Button variant="secondary" to="/marketplace/sell">
                  Verification Status
                </Button>
              </div>
            </header>

            <div className="hb-seller-dash__stats">
              <div className="hb-seller-dash__stat">
                <span className="hb-mono hb-seller-dash__stat-label">
                  Total Products
                </span>
                <p className="hb-seller-dash__stat-value">{counts.total}</p>
              </div>
              <div className="hb-seller-dash__stat">
                <span className="hb-mono hb-seller-dash__stat-label">
                  Published (Public)
                </span>
                <p className="hb-seller-dash__stat-value">{counts.published}</p>
              </div>
              <div className="hb-seller-dash__stat">
                <span className="hb-mono hb-seller-dash__stat-label">
                  Unpublished (Draft)
                </span>
                <p className="hb-seller-dash__stat-value">
                  {counts.unpublished}
                </p>
              </div>
            </div>

            {actionAlert.message && (
              <div
                className={`hb-seller-dash__alert hb-seller-dash__alert--${actionAlert.type}`}
                role={actionAlert.type === 'error' ? 'alert' : 'status'}
              >
                {actionAlert.message}
              </div>
            )}

            {products.length === 0 ? (
              <div className="hb-seller-dash__state" role="status">
                <h2 className="hb-h2 hb-seller-dash__title">
                  No products created yet
                </h2>
                <p className="hb-prose hb-seller-dash__subtitle">
                  Create your first product listing, attach product images, and
                  publish it when ready.
                </p>
                <Button variant="brand" to="/marketplace/seller/products/new">
                  Create First Product
                </Button>
              </div>
            ) : (
              <div className="hb-seller-dash__list" role="list">
                {products.map((product) => {
                  const isLive = Boolean(product.is_published);
                  const isBusy = busyProductId === product.id;
                  return (
                    <article
                      key={product.id}
                      className="hb-seller-product-row"
                      role="listitem"
                    >
                      <div className="hb-seller-product-row__thumb">
                        {product.primary_image_url ? (
                          <img
                            src={product.primary_image_url}
                            alt={product.title}
                            className="hb-seller-product-row__img"
                          />
                        ) : (
                          <Package size={24} aria-hidden="true" />
                        )}
                      </div>

                      <div className="hb-seller-product-row__info">
                        <h2 className="hb-h3 hb-seller-product-row__title">
                          {product.title}
                        </h2>
                        <p className="hb-seller-product-row__meta">
                          {product.category_name} · {product.district_name} ·{' '}
                          {formatProductPrice(product.price)} · Stock:{' '}
                          {product.stock_quantity} · Images:{' '}
                          {product.image_count ?? 0}
                        </p>
                        <div className="hb-seller-product-row__badges">
                          <span
                            className={`hb-seller-pub-badge ${
                              isLive
                                ? 'hb-seller-pub-badge--live'
                                : 'hb-seller-pub-badge--draft'
                            }`}
                          >
                            {isLive ? 'PUBLISHED' : 'UNPUBLISHED'}
                          </span>
                        </div>
                      </div>

                      <div className="hb-seller-product-row__actions">
                        <Button
                          variant="secondary"
                          to={`/marketplace/seller/products/${product.id}/edit`}
                        >
                          Edit &amp; Images
                        </Button>
                        <Button
                          type="button"
                          variant={isLive ? 'secondary' : 'brand'}
                          onClick={() => handleTogglePublication(product)}
                          disabled={isBusy}
                        >
                          {isBusy
                            ? 'Updating…'
                            : isLive
                            ? 'Unpublish'
                            : 'Publish'}
                        </Button>
                        {isLive && (
                          <Button
                            variant="primary"
                            to={`/marketplace/${product.slug}`}
                          >
                            View Public
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
