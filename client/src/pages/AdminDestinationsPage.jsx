import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import Button from '../components/ui/Button.jsx';
import ThumbnailImage from '../components/ui/ThumbnailImage.jsx';
import { apiRequest } from '../services/api.js';
import {
  createAdminDestination,
  deleteAdminDestination,
  fetchAdminDestinationById,
  fetchAdminDestinations,
  toggleAdminDestinationPublish,
  updateAdminDestination,
} from '../services/adminService.js';
import { fetchDestinationDistricts, fetchDestinationDivisions } from '../services/heritageService.js';
import './AdminManagement.css';

const PAGE_SIZE = 15;
const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: '1', label: 'Published' },
  { key: '0', label: 'Unpublished' },
];

function emptyForm() {
  return {
    name: '',
    slug: '',
    district_id: '',
    category_id: '',
    best_season: '',
    entry_info: '',
    description: '',
    is_published: false,
    images: [{ image_url: '', caption: '', is_primary: true }],
  };
}

export default function AdminDestinationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('published') || 'ALL';
  const divisionFilter = searchParams.get('division_id') || '';
  const districtFilter = searchParams.get('district_id') || '';
  const appliedQuery = searchParams.get('q') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(appliedQuery);
  const [divisions, setDivisions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, limit: PAGE_SIZE, offset: 0 });
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [editorMode, setEditorMode] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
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
    Promise.all([
      fetchDestinationDivisions({ signal: controller.signal }).catch(() => []),
      fetchDestinationDistricts({ signal: controller.signal }).catch(() => []),
      apiRequest('/api/destinations/categories', { method: 'GET', signal: controller.signal })
        .then((r) => (Array.isArray(r?.data) ? r.data : []))
        .catch(() => []),
    ]).then(([divRows, distRows, catRows]) => {
      if (controller.signal.aborted) return;
      setDivisions(Array.isArray(divRows) ? divRows : []);
      setDistricts(Array.isArray(distRows) ? distRows : []);
      setCategories(Array.isArray(catRows) ? catRows : []);
    });
    return () => controller.abort();
  }, []);

  const filteredDistricts = useMemo(() => {
    const base = divisionFilter
      ? districts.filter((d) => Number(d.divisionId) === Number(divisionFilter))
      : districts;
    return [...base].sort((a, b) => a.name.localeCompare(b.name));
  }, [districts, divisionFilter]);

  const loadList = useCallback(
    async (signal) => {
      setLoadState('loading');
      setLoadError('');
      try {
        const res = await fetchAdminDestinations({
          q: appliedQuery,
          division_id: divisionFilter || undefined,
          district_id: districtFilter || undefined,
          is_published: statusFilter === 'ALL' ? undefined : statusFilter,
          limit: PAGE_SIZE,
          offset: (page - 1) * PAGE_SIZE,
          signal,
        });
        setItems(res.destinations);
        setPagination(res.pagination);
        setLoadState('ready');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setLoadError(err?.message || 'Unable to load destinations.');
        setLoadState('error');
      }
    },
    [appliedQuery, divisionFilter, districtFilter, statusFilter, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadList(controller.signal);
    return () => controller.abort();
  }, [loadList, reloadKey]);

  async function openEdit(id) {
    setAlert({ type: '', message: '' });
    try {
      const detail = await fetchAdminDestinationById(id);
      if (!detail) return;
      setEditingId(id);
      setForm({
        name: detail.name || '',
        slug: detail.slug || '',
        district_id: detail.district_id ? String(detail.district_id) : '',
        category_id: detail.category_id ? String(detail.category_id) : '',
        best_season: detail.best_season || '',
        entry_info: detail.entry_info || '',
        description: detail.description || '',
        is_published: Boolean(detail.is_published),
        images: Array.isArray(detail.images) && detail.images.length
          ? detail.images.map((i) => ({
              image_url: i.image_url || '',
              caption: i.caption || '',
              is_primary: Boolean(i.is_primary),
            }))
          : [{ image_url: '', caption: '', is_primary: true }],
      });
      setEditorMode('edit');
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Unable to load destination details.' });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setAlert({ type: '', message: '' });
    try {
      const payload = {
        ...form,
        district_id: Number(form.district_id),
        category_id: Number(form.category_id),
        images: form.images.filter((i) => i.image_url.trim()),
      };
      if (editorMode === 'edit' && editingId) {
        await updateAdminDestination(editingId, payload);
        setAlert({ type: 'success', message: 'Destination updated.' });
      } else {
        await createAdminDestination(payload);
        setAlert({ type: 'success', message: 'Destination created.' });
      }
      setEditorMode(null);
      setEditingId(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Unable to save destination.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(row) {
    setBusyId(row.id);
    setAlert({ type: '', message: '' });
    try {
      const next = !row.is_published;
      await toggleAdminDestinationPublish(row.id, next);
      setAlert({ type: 'success', message: `${row.name} marked ${next ? 'Published' : 'Unpublished'}.` });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Unable to update publish state.' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id) {
    setBusyId(id);
    setAlert({ type: '', message: '' });
    try {
      await deleteAdminDestination(id);
      setConfirmDeleteId(null);
      setAlert({ type: 'success', message: 'Destination deleted.' });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Unable to delete destination.' });
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / PAGE_SIZE));

  return (
    <section className="hb-adm-page" aria-labelledby="admin-dest-heading">
      <header className="hb-adm-header">
        <p className="hb-eyebrow hb-adm-eyebrow">ADMINISTRATION · 64-DISTRICT ATLAS</p>
        <div className="hb-adm-header__row">
          <div>
            <h1 id="admin-dest-heading" className="hb-h1 hb-adm-title">
              Destinations Manager
            </h1>
            <p className="hb-prose hb-adm-subtitle">
              Create, edit, publish, and curate images for destinations displayed on the public atlas.
            </p>
          </div>
          <Button
            type="button"
            variant="brand"
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm());
              setEditorMode('create');
            }}
          >
            New Destination
          </Button>
        </div>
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
            placeholder="Search destinations..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Button type="submit" variant="secondary">Search</Button>
        </form>

        <select
          className="hb-adm-select"
          aria-label="Filter by division"
          value={divisionFilter}
          onChange={(e) => updateParams({ division_id: e.target.value, district_id: '', page: 1 })}
        >
          <option value="">All Divisions</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>

        <select
          className="hb-adm-select"
          aria-label="Filter by district"
          value={districtFilter}
          onChange={(e) => updateParams({ district_id: e.target.value, page: 1 })}
        >
          <option value="">All Districts</option>
          {filteredDistricts.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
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

      {editorMode && (
        <form className="hb-adm-panel" onSubmit={handleSubmit}>
          <h2 className="hb-adm-panel__title">
            {editorMode === 'edit' ? 'Edit Destination' : 'Create Destination'}
          </h2>
          <div className="hb-adm-form-grid">
            <div className="hb-adm-field">
              <label htmlFor="dest-name">Name</label>
              <input
                id="dest-name"
                className="hb-adm-input"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="hb-adm-field">
              <label htmlFor="dest-slug">Slug (optional)</label>
              <input
                id="dest-slug"
                className="hb-adm-input"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              />
            </div>
            <div className="hb-adm-field">
              <label htmlFor="dest-district">District</label>
              <select
                id="dest-district"
                className="hb-adm-select"
                required
                value={form.district_id}
                onChange={(e) => setForm((f) => ({ ...f, district_id: e.target.value }))}
              >
                <option value="">Select district</option>
                {[...districts].sort((a, b) => a.name.localeCompare(b.name)).map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="hb-adm-field">
              <label htmlFor="dest-category">Category</label>
              <select
                id="dest-category"
                className="hb-adm-select"
                required
                value={form.category_id}
                onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="hb-adm-field">
              <label htmlFor="dest-season">Best Season</label>
              <input
                id="dest-season"
                className="hb-adm-input"
                value={form.best_season}
                onChange={(e) => setForm((f) => ({ ...f, best_season: e.target.value }))}
              />
            </div>
            <div className="hb-adm-field">
              <label htmlFor="dest-entry">Entry Info</label>
              <input
                id="dest-entry"
                className="hb-adm-input"
                value={form.entry_info}
                onChange={(e) => setForm((f) => ({ ...f, entry_info: e.target.value }))}
              />
            </div>
          </div>

          <div className="hb-adm-field" style={{ marginBottom: '1rem' }}>
            <label htmlFor="dest-desc">Description</label>
            <textarea
              id="dest-desc"
              className="hb-adm-textarea"
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="hb-adm-field" style={{ marginBottom: '1rem' }}>
            <label>Images</label>
            {form.images.map((img, idx) => (
              <div key={idx} className="hb-adm-img-row">
                <input
                  type="text"
                  className="hb-adm-input"
                  placeholder="Image URL (/images/... or https://...)"
                  value={img.image_url}
                  onChange={(e) => {
                    const next = [...form.images];
                    next[idx] = { ...next[idx], image_url: e.target.value };
                    setForm((f) => ({ ...f, images: next }));
                  }}
                />
                <input
                  type="text"
                  className="hb-adm-input"
                  placeholder="Caption"
                  value={img.caption}
                  onChange={(e) => {
                    const next = [...form.images];
                    next[idx] = { ...next[idx], caption: e.target.value };
                    setForm((f) => ({ ...f, images: next }));
                  }}
                />
                <label className="hb-adm-check">
                  <input
                    type="radio"
                    name="dest-primary"
                    checked={Boolean(img.is_primary)}
                    onChange={() => {
                      const next = form.images.map((row, i) => ({ ...row, is_primary: i === idx }));
                      setForm((f) => ({ ...f, images: next }));
                    }}
                  />
                  <span>Primary</span>
                </label>
                {form.images.length > 1 && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }))}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <div>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    images: [...f.images, { image_url: '', caption: '', is_primary: false }],
                  }))
                }
              >
                Add Image
              </Button>
            </div>
          </div>

          <label className="hb-adm-check" style={{ marginBottom: '1rem' }}>
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))}
            />
            <span>Published on public atlas</span>
          </label>

          <div className="hb-adm-actions">
            <Button type="submit" variant="brand" disabled={saving}>
              {saving ? 'Saving...' : editorMode === 'edit' ? 'Save Changes' : 'Create Destination'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setEditorMode(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loadState === 'loading' && <div className="hb-adm-alert" role="status">Loading destinations...</div>}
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
            {items.length === 0 && <div className="hb-adm-alert">No matching destinations found.</div>}
            {items.map((row) => (
              <article key={row.id} className="hb-adm-row">
                <div className="hb-adm-row__main">
                  <ThumbnailImage
                    src={row.primary_image_url}
                    alt={row.name}
                    className="hb-adm-row__thumb"
                  />
                  <div className="hb-adm-row__info">
                    <h2 className="hb-adm-row__title">{row.name}</h2>
                    <p className="hb-adm-row__meta">
                      {row.category_name} · {row.district_name}, {row.division_name}
                    </p>
                    <div className="hb-adm-badges">
                      <span className={`hb-adm-badge ${row.is_published ? 'hb-adm-badge--ok' : 'hb-adm-badge--warn'}`}>
                        {row.is_published ? 'Published' : 'Unpublished'}
                      </span>
                      <span className="hb-adm-badge">{row.slug}</span>
                    </div>
                  </div>
                </div>
                <div className="hb-adm-actions">
                  <Button type="button" variant="secondary" onClick={() => openEdit(row.id)}>
                    Edit
                  </Button>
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
            <span>{pagination.total} destinations · Page {page} of {totalPages}</span>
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
