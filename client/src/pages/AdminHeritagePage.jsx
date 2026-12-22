import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import ThumbnailImage from '../components/ui/ThumbnailImage.jsx';
import AdminHeritageForm from '../components/admin/AdminHeritageForm.jsx';
import {
  createAdminHeritageRecord,
  deleteAdminHeritageRecord,
  fetchAdminHeritageRecordById,
  fetchAdminHeritageRecords,
  updateAdminHeritageRecord,
  updateAdminHeritageStatus,
} from '../services/adminService.js';
import {
  fetchDestinationDistricts,
  fetchDestinationDivisions,
  fetchHeritageCategories,
} from '../services/heritageService.js';
import './AdminHeritagePage.css';

const STATUS_TABS = ['All', 'Published', 'Draft', 'Archived'];
const WORKFLOW_STATUSES = ['Draft', 'Published', 'Archived'];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'title_asc', label: 'Title (A–Z)' },
  { value: 'title_desc', label: 'Title (Z–A)' },
];
const PAGE_SIZE = 15;

function formatTimestamp(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatJsonPreview(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return '';
  }
}

export default function AdminHeritagePage() {
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [districts, setDistricts] = useState([]);

  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, limit: PAGE_SIZE, offset: 0 });
  const [listState, setListState] = useState('loading');
  const [listError, setListError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedId, setSelectedId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailState, setDetailState] = useState('idle');
  const [detailError, setDetailError] = useState('');

  const [panelMode, setPanelMode] = useState('view');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchHeritageCategories({ signal: controller.signal }).catch(() => []),
      fetchDestinationDivisions({ signal: controller.signal }).catch(() => []),
      fetchDestinationDistricts({ signal: controller.signal }).catch(() => []),
    ]).then(([catRows, divRows, distRows]) => {
      if (controller.signal.aborted) return;
      setCategories(Array.isArray(catRows) ? catRows : []);
      setDivisions(Array.isArray(divRows) ? divRows : []);
      setDistricts(Array.isArray(distRows) ? distRows : []);
    });
    return () => controller.abort();
  }, []);

  const filteredDistrictOptions = useMemo(() => {
    const base = divisionFilter
      ? districts.filter((d) => d.divisionId === Number(divisionFilter))
      : districts;
    return [...base].sort((a, b) =>
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
    );
  }, [districts, divisionFilter]);

  const loadRecords = useCallback(
    async (signal) => {
      setListState('loading');
      setListError('');
      try {
        const res = await fetchAdminHeritageRecords({
          status: statusFilter,
          category_id: categoryFilter,
          division_id: divisionFilter,
          district_id: districtFilter,
          q: appliedQuery,
          sort: sortBy,
          limit: PAGE_SIZE,
          offset: (page - 1) * PAGE_SIZE,
          signal,
        });
        if (signal?.aborted) return;
        setRecords(res.records);
        setPagination({
          total: res.pagination?.total ?? res.records.length,
          limit: res.pagination?.limit ?? PAGE_SIZE,
          offset: res.pagination?.offset ?? (page - 1) * PAGE_SIZE,
        });
        setSelectedId((prev) =>
          res.records.some((item) => item.id === prev)
            ? prev
            : res.records[0]?.id ?? null
        );
        setListState('ready');
      } catch (err) {
        if (signal?.aborted || err?.name === 'AbortError') return;
        setRecords([]);
        setSelectedId(null);
        setListError(err?.message || 'Unable to load heritage records.');
        setListState('error');
      }
    },
    [statusFilter, categoryFilter, divisionFilter, districtFilter, appliedQuery, sortBy, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadRecords(controller.signal);
    return () => controller.abort();
  }, [loadRecords, reloadKey]);

  const loadSelectedDetail = useCallback(async (id, signal) => {
    if (!id) {
      setSelectedDetail(null);
      setDetailState('idle');
      setDetailError('');
      return;
    }
    setDetailState('loading');
    setDetailError('');
    try {
      const detail = await fetchAdminHeritageRecordById(id, { signal });
      if (signal?.aborted) return;
      setSelectedDetail(detail);
      setDetailState('ready');
    } catch (err) {
      if (signal?.aborted || err?.name === 'AbortError') return;
      setSelectedDetail(null);
      setDetailError(err?.message || 'Unable to load record details.');
      setDetailState('error');
    }
  }, []);

  useEffect(() => {
    if (panelMode === 'create') return undefined;
    const controller = new AbortController();
    loadSelectedDetail(selectedId, controller.signal);
    return () => controller.abort();
  }, [selectedId, panelMode, reloadKey, loadSelectedDetail]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    setAppliedQuery(searchInput.trim());
    setPage(1);
  }

  async function handleFormSubmit(payload) {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setFormError('');
    setFeedback({ type: '', message: '' });

    try {
      if (panelMode === 'create') {
        const created = await createAdminHeritageRecord(payload);
        setPanelMode('view');
        if (created?.id) {
          setSelectedId(created.id);
          setSelectedDetail(created);
          setDetailState('ready');
        }
        setPage(1);
        setFeedback({
          type: 'success',
          message: `Created heritage record "${created?.title || payload.data.title}".`,
        });
        setReloadKey((k) => k + 1);
      } else if (panelMode === 'edit' && selectedDetail?.id) {
        const updated = await updateAdminHeritageRecord(selectedDetail.id, payload);
        setPanelMode('view');
        if (updated) {
          setSelectedDetail(updated);
        }
        setFeedback({
          type: 'success',
          message: `Updated heritage record "${updated?.title || payload.data.title}".`,
        });
        setReloadKey((k) => k + 1);
      }
    } catch (err) {
      setFormError(err?.message || 'Unable to save heritage record.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusChange(nextStatus) {
    if (!selectedDetail || selectedDetail.status === nextStatus || statusBusy) return;
    setStatusBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      const updated = await updateAdminHeritageStatus(selectedDetail.id, nextStatus);
      if (updated) {
        setSelectedDetail(updated);
      }
      setFeedback({
        type: 'success',
        message: `Updated status of "${selectedDetail.title}" to ${nextStatus}.`,
      });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to update publication status.',
      });
    } finally {
      setStatusBusy(false);
    }
  }

  async function handleDeleteConfirm(id) {
    if (isDeleting) return;
    setIsDeleting(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteAdminHeritageRecord(id);
      setConfirmDeleteId(null);
      setFeedback({
        type: 'success',
        message: `Heritage record #${id} deleted.`,
      });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setConfirmDeleteId(null);
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to delete heritage record.',
      });
    } finally {
      setIsDeleting(false);
    }
  }

  const totalPages = Math.max(
    1,
    Math.ceil((pagination.total || 0) / (pagination.limit || PAGE_SIZE))
  );
  const startItem = pagination.total === 0 ? 0 : pagination.offset + 1;
  const endItem = Math.min(pagination.total, pagination.offset + records.length);

  const formattedAttrs = selectedDetail
    ? formatJsonPreview(selectedDetail.attributes_json)
    : '';

  return (
    <section
      className="hb-admin-heritage"
      aria-labelledby="admin-heritage-heading"
    >
      <div className="hb-admin-heritage__container">
        <header className="hb-admin-heritage__header">
          <div>
            <h1 id="admin-heritage-heading" className="hb-h1 hb-admin-heritage__title">
              Heritage Records
            </h1>
            <p className="hb-prose hb-admin-heritage__subtitle">
              Create, edit, publish, and archive heritage entries across all 64 districts.
            </p>
          </div>
          <Button
            type="button"
            variant="brand"
            onClick={() => {
              setPanelMode('create');
              setFormError('');
              setConfirmDeleteId(null);
              setFeedback({ type: '', message: '' });
            }}
          >
            <Plus size={16} aria-hidden="true" />
            <span>New Heritage Record</span>
          </Button>
        </header>

        <div className="hb-admin-heritage__toolbar">
          <div
            className="hb-admin-heritage__tabs"
            role="tablist"
            aria-label="Filter heritage records by status"
          >
            {STATUS_TABS.map((tab) => {
              const isActive = statusFilter === tab;
              return (
                <button
                  key={tab}
                  id={`admin-heritage-tab-${tab.toLowerCase()}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="admin-heritage-tabpanel"
                  className={`hb-admin-heritage__tab${
                    isActive ? ' hb-admin-heritage__tab--active' : ''
                  }`}
                  onClick={() => {
                    setStatusFilter(tab);
                    setPage(1);
                    setFeedback({ type: '', message: '' });
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="hb-admin-heritage__filters">
            <div className="hb-admin-heritage__filter-item">
              <label htmlFor="admin-heritage-category" className="hb-admin-heritage__sr-only">
                Filter by category
              </label>
              <select
                id="admin-heritage-category"
                aria-label="Filter by category"
                className="hb-admin-heritage__select"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="hb-admin-heritage__filter-item">
              <label htmlFor="admin-heritage-division" className="hb-admin-heritage__sr-only">
                Filter by division
              </label>
              <select
                id="admin-heritage-division"
                aria-label="Filter by division"
                className="hb-admin-heritage__select"
                value={divisionFilter}
                onChange={(e) => {
                  setDivisionFilter(e.target.value);
                  setDistrictFilter('');
                  setPage(1);
                }}
              >
                <option value="">All Divisions</option>
                {divisions.map((div) => (
                  <option key={div.id} value={String(div.id)}>
                    {div.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="hb-admin-heritage__filter-item">
              <label htmlFor="admin-heritage-district" className="hb-admin-heritage__sr-only">
                Filter by district
              </label>
              <select
                id="admin-heritage-district"
                aria-label="Filter by district"
                className="hb-admin-heritage__select"
                value={districtFilter}
                onChange={(e) => {
                  setDistrictFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Districts</option>
                {filteredDistrictOptions.map((dist) => (
                  <option key={dist.id} value={String(dist.id)}>
                    {dist.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="hb-admin-heritage__filter-item">
              <label htmlFor="admin-heritage-sort" className="hb-admin-heritage__sr-only">
                Sort heritage records
              </label>
              <select
                id="admin-heritage-sort"
                aria-label="Sort heritage records"
                className="hb-admin-heritage__select"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <form
            className="hb-admin-heritage__search"
            onSubmit={handleSearchSubmit}
          >
            <label htmlFor="admin-heritage-search" className="hb-admin-heritage__sr-only">
              Search heritage records
            </label>
            <input
              id="admin-heritage-search"
              type="search"
              maxLength={100}
              aria-label="Search heritage records"
              placeholder="Search title, summary, details, or tag…"
              className="hb-admin-heritage__search-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="brand">
              Search
            </Button>
            {appliedQuery && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSearchInput('');
                  setAppliedQuery('');
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </form>
        </div>

        <div aria-live="polite">
          {feedback.message && (
            <div
              className={`hb-admin-heritage__feedback hb-admin-heritage__feedback--${feedback.type}`}
              role={feedback.type === 'error' ? 'alert' : 'status'}
            >
              {feedback.message}
            </div>
          )}
        </div>

        <div
          id="admin-heritage-tabpanel"
          role="tabpanel"
          aria-labelledby={`admin-heritage-tab-${statusFilter.toLowerCase()}`}
        >
          <div className="hb-admin-heritage__grid">
            <div className="hb-admin-heritage__list-col">
              {listState === 'loading' && (
                <div className="hb-admin-heritage__state" role="status">
                  Loading heritage records…
                </div>
              )}

              {listState === 'error' && (
                <div className="hb-admin-heritage__state hb-admin-heritage__state--error" role="alert">
                  <p>{listError}</p>
                  <Button type="button" variant="brand" onClick={() => setReloadKey((k) => k + 1)}>
                    Retry
                  </Button>
                </div>
              )}

              {listState === 'ready' && records.length === 0 && (
                <div className="hb-admin-heritage__state" role="status">
                  No heritage records match the active filters.
                </div>
              )}

              {listState === 'ready' && records.length > 0 && (
                <>
                  <div
                    className="hb-admin-heritage__list"
                    role="list"
                    aria-label="Heritage records"
                  >
                    {records.map((item) => {
                      const isSelected = panelMode !== 'create' && item.id === selectedId;
                      const statusSlug = String(item.status || 'Draft').toLowerCase();
                      return (
                        <div key={item.id} role="listitem">
                          <button
                            type="button"
                            className={`hb-admin-heritage-item${
                              isSelected ? ' hb-admin-heritage-item--selected' : ''
                            }`}
                            aria-current={isSelected ? 'true' : undefined}
                            onClick={() => {
                              setSelectedId(item.id);
                              setPanelMode('view');
                              setFormError('');
                              setConfirmDeleteId(null);
                              setFeedback({ type: '', message: '' });
                            }}
                          >
                            <div className="hb-admin-heritage-item__thumb">
                              <ThumbnailImage
                                src={item.primary_image_url}
                                alt=""
                                className="hb-admin-heritage-item__img"
                                iconSize={18}
                              />
                            </div>
                            <div className="hb-admin-heritage-item__body">
                              <div className="hb-admin-heritage-item__top">
                                <span className="hb-admin-heritage-item__title">
                                  {item.title}
                                </span>
                                <span className={`hb-ah-badge hb-ah-badge--${statusSlug}`}>
                                  {item.status}
                                </span>
                              </div>
                              <span className="hb-mono hb-admin-heritage-item__meta">
                                {item.category_name} · {item.district_name}, {item.division_name}
                              </span>
                            </div>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <nav
                    className="hb-admin-heritage__pagination"
                    aria-label="Heritage records pagination"
                  >
                    <span className="hb-mono hb-admin-heritage__pagination-info">
                      Showing {startItem}–{endItem} of {pagination.total}
                    </span>
                    {totalPages > 1 && (
                      <div className="hb-admin-heritage__pagination-controls">
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          Previous
                        </Button>
                        <span className="hb-mono">
                          Page {page} of {totalPages}
                        </span>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => p + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </nav>
                </>
              )}
            </div>

            <div className="hb-admin-heritage__panel">
              {panelMode === 'create' && (
                <AdminHeritageForm
                  key="create-new"
                  mode="create"
                  categories={categories}
                  districts={districts}
                  isSubmitting={isSubmitting}
                  serverError={formError}
                  onSubmit={handleFormSubmit}
                  onCancel={() => {
                    setPanelMode('view');
                    setFormError('');
                  }}
                />
              )}

              {panelMode === 'edit' && selectedDetail && (
                <AdminHeritageForm
                  key={`edit-${selectedDetail.id}`}
                  mode="edit"
                  initialRecord={selectedDetail}
                  categories={categories}
                  districts={districts}
                  isSubmitting={isSubmitting}
                  serverError={formError}
                  onSubmit={handleFormSubmit}
                  onCancel={() => {
                    setPanelMode('view');
                    setFormError('');
                  }}
                />
              )}

              {panelMode === 'view' && (
                <>
                  {!selectedId && (
                    <div className="hb-admin-heritage__placeholder">
                      Select a record from the list to inspect details, or create a new heritage record.
                    </div>
                  )}

                  {selectedId && detailState === 'loading' && (
                    <div className="hb-admin-heritage__placeholder" role="status">
                      Loading record details…
                    </div>
                  )}

                  {selectedId && detailState === 'error' && (
                    <div className="hb-admin-heritage__state hb-admin-heritage__state--error" role="alert">
                      <p>{detailError}</p>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => loadSelectedDetail(selectedId)}
                      >
                        Retry
                      </Button>
                    </div>
                  )}

                  {selectedId && detailState === 'ready' && selectedDetail && (
                    <div className="hb-admin-heritage-detail">
                      <div className="hb-admin-heritage-detail__head">
                        <div>
                          <span className="hb-mono hb-admin-heritage-detail__id">
                            Record #{selectedDetail.id}
                          </span>
                          <h2 className="hb-h2 hb-admin-heritage-detail__title">
                            {selectedDetail.title}
                          </h2>
                          <p className="hb-admin-heritage-detail__loc">
                            {selectedDetail.category_name} · {selectedDetail.district_name},{' '}
                            {selectedDetail.division_name}
                          </p>
                        </div>
                        <span
                          className={`hb-ah-badge hb-ah-badge--${String(
                            selectedDetail.status || 'Draft'
                          ).toLowerCase()}`}
                        >
                          {selectedDetail.status}
                        </span>
                      </div>

                      <div className="hb-admin-heritage-detail__workflow">
                        <span className="hb-mono hb-admin-heritage-detail__label">
                          Status Workflow
                        </span>
                        <div className="hb-admin-heritage-detail__workflow-btns">
                          {WORKFLOW_STATUSES.map((st) => {
                            const isCurrent = selectedDetail.status === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                className={`hb-admin-heritage__tab${
                                  isCurrent ? ' hb-admin-heritage__tab--active' : ''
                                }`}
                                disabled={isCurrent || statusBusy}
                                onClick={() => handleStatusChange(st)}
                              >
                                {st}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="hb-admin-heritage-detail__actions">
                        <Button
                          type="button"
                          variant="brand"
                          onClick={() => {
                            setFormError('');
                            setConfirmDeleteId(null);
                            setPanelMode('edit');
                          }}
                        >
                          <Pencil size={15} aria-hidden="true" />
                          <span>Edit Record</span>
                        </Button>

                        {selectedDetail.status === 'Published' && (
                          <Button variant="secondary" to={`/heritage/${selectedDetail.id}`}>
                            <ExternalLink size={15} aria-hidden="true" />
                            <span>View Public Page</span>
                          </Button>
                        )}

                        {confirmDeleteId === selectedDetail.id ? (
                          <>
                            <Button
                              type="button"
                              variant="primary"
                              disabled={isDeleting}
                              onClick={() => handleDeleteConfirm(selectedDetail.id)}
                            >
                              {isDeleting ? 'Deleting…' : 'Confirm Delete'}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(selectedDetail.id)}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                            <span>Delete</span>
                          </Button>
                        )}
                      </div>

                      <dl className="hb-admin-heritage-detail__meta">
                        <div>
                          <dt className="hb-mono hb-admin-heritage-detail__label">Specialty Tag</dt>
                          <dd>{selectedDetail.specialty_tag || '—'}</dd>
                        </div>
                        <div>
                          <dt className="hb-mono hb-admin-heritage-detail__label">Last Updated</dt>
                          <dd>{formatTimestamp(selectedDetail.updated_at)}</dd>
                        </div>
                      </dl>

                      {selectedDetail.summary && (
                        <div className="hb-admin-heritage-detail__block">
                          <span className="hb-mono hb-admin-heritage-detail__label">Summary</span>
                          <p className="hb-admin-heritage-detail__text">{selectedDetail.summary}</p>
                        </div>
                      )}

                      <div className="hb-admin-heritage-detail__block">
                        <span className="hb-mono hb-admin-heritage-detail__label">Details</span>
                        <p className="hb-admin-heritage-detail__text">{selectedDetail.details}</p>
                      </div>

                      {Array.isArray(selectedDetail.images) && selectedDetail.images.length > 0 && (
                        <div className="hb-admin-heritage-detail__block">
                          <span className="hb-mono hb-admin-heritage-detail__label">
                            Attached Images ({selectedDetail.images.length})
                          </span>
                          <div className="hb-admin-heritage-detail__images">
                            {selectedDetail.images.map((img) => (
                              <figure key={img.id || img.image_url} className="hb-admin-heritage-detail__fig">
                                <ThumbnailImage
                                  src={img.image_url}
                                  alt={img.caption || selectedDetail.title}
                                  className="hb-admin-heritage-detail__img"
                                  iconSize={20}
                                />
                                <figcaption className="hb-admin-heritage-detail__caption">
                                  <span>{img.caption || img.image_url}</span>
                                  {Boolean(img.is_primary) && (
                                    <span className="hb-mono hb-ah-badge hb-ah-badge--published">
                                      Primary
                                    </span>
                                  )}
                                </figcaption>
                              </figure>
                            ))}
                          </div>
                        </div>
                      )}

                      {formattedAttrs && (
                        <div className="hb-admin-heritage-detail__block">
                          <span className="hb-mono hb-admin-heritage-detail__label">
                            Attributes JSON
                          </span>
                          <pre className="hb-admin-heritage-detail__json">{formattedAttrs}</pre>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
