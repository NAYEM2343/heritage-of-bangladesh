import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import Button from '../components/ui/Button.jsx';
import ThumbnailImage from '../components/ui/ThumbnailImage.jsx';
import {
  deleteAdminProduct,
  fetchAdminProducts,
  toggleAdminProductPublish,
} from '../services/adminService.js';
import { fetchProductCategories, formatProductPrice } from '../services/productService.js';
import './AdminManagement.css';

const PAGE_SIZE = 15;
const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: '1', label: 'Published' },
  { key: '0', label: 'Unpublished' },
];

export default function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('published') || 'ALL';
  const categoryFilter = searchParams.get('category_id') || '';
  const appliedQuery = searchParams.get('q') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(appliedQuery);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, limit: PAGE_SIZE, offset: 0 });
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [alert, setAlert] = useState({ type: '', message: '' });

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '' || v === 'ALL') next.delete(k);
      else next.set(k, String(v));
    });
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchProductCategories({ signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted) setCategories(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const loadProducts = useCallback(
    async (signal) => {
      setLoadState('loading');
      setLoadError('');
      try {
        const res = await fetchAdminProducts({
          q: appliedQuery,
          category_id: categoryFilter || undefined,
          is_published: statusFilter === 'ALL' ? undefined : statusFilter,
          limit: PAGE_SIZE,
          offset: (page - 1) * PAGE_SIZE,
          signal,
        });
        setProducts(res.products);
        setPagination(res.pagination);
        setLoadState('ready');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setLoadError(err?.message || 'Unable to load products.');
        setLoadState('error');
      }
    },
    [appliedQuery, categoryFilter, statusFilter, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProducts(controller.signal);
    return () => controller.abort();
  }, [loadProducts, reloadKey]);

  async function handleTogglePublish(row) {
    setBusyId(row.id);
    setAlert({ type: '', message: '' });
    try {
      const next = !row.is_published;
      await toggleAdminProductPublish(row.id, next);
      setAlert({ type: 'success', message: `${row.title} is now ${next ? 'Published' : 'Unpublished'}.` });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Unable to update product status.' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id) {
    setBusyId(id);
    setAlert({ type: '', message: '' });
    try {
      await deleteAdminProduct(id);
      setConfirmDeleteId(null);
      setAlert({ type: 'success', message: 'Product deleted.' });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Unable to delete product.' });
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / PAGE_SIZE));

  return (
    <section className="hb-adm-page" aria-labelledby="admin-products-heading">
      <header className="hb-adm-header">
        <p className="hb-eyebrow hb-adm-eyebrow">ADMINISTRATION · MARKETPLACE</p>
        <h1 id="admin-products-heading" className="hb-h1 hb-adm-title">
          Products Moderation
        </h1>
        <p className="hb-prose hb-adm-subtitle">
          Review published and hidden artisan listings, unpublish policy violations, or remove unused products.
        </p>
      </header>

      <div className="hb-adm-toolbar">
        <div className="hb-adm-tabs" role="tablist" aria-label="Publish status filter">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === t.key}
              className={`hb-adm-tab${statusFilter === t.key ? ' is-active' : ''}`}
              onClick={() => updateParams({ published: t.key, page: 1 })}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form
          className="hb-adm-search"
          onSubmit={(e) => {
            e.preventDefault();
            updateParams({ q: searchInput.trim(), page: 1 });
          }}
        >
          <input
            type="search"
            className="hb-adm-input"
            placeholder="Search products or sellers..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Button type="submit" variant="secondary">Search</Button>
        </form>

        <select
          className="hb-adm-select"
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => updateParams({ category_id: e.target.value, page: 1 })}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {alert.message && (
        <div
          className={`hb-adm-alert ${alert.type === 'error' ? 'hb-adm-alert--error' : 'hb-adm-alert--success'}`}
          role={alert.type === 'error' ? 'alert' : 'status'}
        >
          {alert.message}
        </div>
      )}

      {loadState === 'loading' && <div className="hb-adm-alert" role="status">Loading products...</div>}
      {loadState === 'error' && (
        <div className="hb-adm-alert hb-adm-alert--error" role="alert">
          {loadError}
          <div style={{ marginTop: '0.5rem' }}>
            <Button type="button" variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              Retry
            </Button>
          </div>
        </div>
      )}

      {loadState === 'ready' && (
        <>
          <div className="hb-adm-list">
            {products.length === 0 && <div className="hb-adm-alert">No matching products found.</div>}
            {products.map((row) => (
              <article key={row.id} className="hb-adm-row">
                <div className="hb-adm-row__main">
                  <ThumbnailImage
                    src={row.primary_image_url}
                    alt={row.title}
                    className="hb-adm-row__thumb"
                  />
                  <div className="hb-adm-row__info">
                    <h2 className="hb-adm-row__title">{row.title}</h2>
                    <p className="hb-adm-row__meta">
                      {row.shop_name} · {row.category_name} · {row.district_name}
                    </p>
                    <div className="hb-adm-badges">
                      <span className={`hb-adm-badge ${row.is_published ? 'hb-adm-badge--ok' : 'hb-adm-badge--warn'}`}>
                        {row.is_published ? 'Published' : 'Unpublished'}
                      </span>
                      <span className="hb-adm-badge">{formatProductPrice(row.price)}</span>
                      <span className="hb-adm-badge">Stock: {row.stock_quantity}</span>
                    </div>
                  </div>
                </div>
                <div className="hb-adm-actions">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busyId === row.id}
                    onClick={() => handleTogglePublish(row)}
                  >
                    {row.is_published ? 'Unpublish' : 'Publish'}
                  </Button>
                  {confirmDeleteId !== row.id ? (
                    <Button type="button" variant="secondary" onClick={() => setConfirmDeleteId(row.id)}>
                      Delete
                    </Button>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="brand"
                        disabled={busyId === row.id}
                        onClick={() => handleDelete(row.id)}
                      >
                        Confirm Delete
                      </Button>
                      <Button type="button" variant="secondary" onClick={() => setConfirmDeleteId(null)}>
                        Cancel
                      </Button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="hb-adm-pagination">
            <span>{pagination.total} products · Page {page} of {totalPages}</span>
            <div className="hb-adm-actions">
              <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => updateParams({ page: page - 1 })}>
                Previous
              </Button>
              <Button type="button" variant="secondary" disabled={page >= totalPages} onClick={() => updateParams({ page: page + 1 })}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
