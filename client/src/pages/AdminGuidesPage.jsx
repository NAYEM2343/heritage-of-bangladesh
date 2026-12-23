import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import Button from '../components/ui/Button.jsx';
import {
  fetchAdminGuideApplicationById,
  fetchAdminGuideApplications,
  fetchAdminGuideBookings,
  fetchAdminGuideDirectory,
  reviewAdminGuideApplication,
  toggleAdminGuideActive,
} from '../services/adminService.js';
import { formatProductPrice } from '../services/productService.js';
import { formatOrderTimestamp } from '../services/orderService.js';
import './AdminGuidesPage.css';
import './AdminManagement.css';

const TOP_TABS = [
  { key: 'applications', label: 'Applications' },
  { key: 'directory', label: 'Verified Guides' },
  { key: 'bookings', label: 'Tour Bookings' },
];
const APP_STATUS_TABS = ['PENDING', 'APPROVED', 'REJECTED', 'ALL'];
const BOOKING_STATUS_TABS = ['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'DECLINED', 'CANCELLED'];
const PAGE_SIZE = 15;

export default function AdminGuidesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'applications';
  const statusFilter = searchParams.get('status') || (activeTab === 'bookings' ? 'ALL' : 'PENDING');
  const appliedQuery = searchParams.get('q') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(appliedQuery);
  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [selectedAppDetail, setSelectedAppDetail] = useState(null);
  const [guides, setGuides] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, limit: PAGE_SIZE, offset: 0 });
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [notesById, setNotesById] = useState({});
  const [submittingId, setSubmittingId] = useState(null);
  const [confirmGuideId, setConfirmGuideId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') next.delete(k);
      else next.set(k, String(v));
    });
    setSearchParams(next, { replace: true });
  };

  const loadData = useCallback(
    async (signal) => {
      setLoadState('loading');
      setLoadError('');
      try {
        if (activeTab === 'directory') {
          const res = await fetchAdminGuideDirectory({
            q: appliedQuery,
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
            signal,
          });
          setGuides(res.guides);
          setPagination(res.pagination);
        } else if (activeTab === 'bookings') {
          const res = await fetchAdminGuideBookings({
            status: statusFilter,
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
            signal,
          });
          setBookings(res.bookings);
          setPagination(res.pagination);
        } else {
          const res = await fetchAdminGuideApplications({
            status: statusFilter,
            q: appliedQuery,
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
            signal,
          });
          setApplications(res.applications);
          setPagination(res.pagination);
          setSelectedAppId((prev) =>
            res.applications.some((a) => a.id === prev) ? prev : res.applications[0]?.id ?? null
          );
        }
        setLoadState('ready');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setLoadError(err?.message || 'Unable to load guide data.');
        setLoadState('error');
      }
    },
    [activeTab, statusFilter, appliedQuery, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData, reloadKey]);

  useEffect(() => {
    if (activeTab !== 'applications' || !selectedAppId) {
      setSelectedAppDetail(null);
      return undefined;
    }
    const controller = new AbortController();
    fetchAdminGuideApplicationById(selectedAppId, { signal: controller.signal })
      .then((detail) => {
        if (!controller.signal.aborted) setSelectedAppDetail(detail);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [activeTab, selectedAppId, reloadKey]);

  async function handleReview(application, decision) {
    if (submittingId) return;
    setActionError('');
    setActionSuccess('');
    setSubmittingId(application.id);
    try {
      await reviewAdminGuideApplication(application.id, {
        decision,
        notes: notesById[application.id] || '',
      });
      setActionSuccess(
        decision === 'APPROVED'
          ? `Approved ${application.applicant_name || 'guide application'} and granted GUIDE role.`
          : `Rejected guide application for ${application.applicant_name || 'applicant'}.`
      );
      setReloadKey((k) => k + 1);
    } catch (err) {
      setActionError(err?.message || 'Unable to submit review decision.');
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleToggleGuide(guide) {
    setActionError('');
    setActionSuccess('');
    setSubmittingId(`guide-${guide.id}`);
    try {
      const next = !guide.is_active;
      await toggleAdminGuideActive(guide.id, next);
      setConfirmGuideId(null);
      setActionSuccess(`${guide.full_name} is now ${next ? 'ACTIVE' : 'SUSPENDED'}.`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setActionError(err?.message || 'Unable to update guide status.');
    } finally {
      setSubmittingId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / PAGE_SIZE));
  const selectedApp =
    selectedAppDetail && selectedAppDetail.id === selectedAppId
      ? selectedAppDetail
      : applications.find((a) => a.id === selectedAppId) || null;

  return (
    <section className="hb-adm-page" aria-labelledby="hb-admin-guides-title">
      <header className="hb-adm-header">
        <p className="hb-eyebrow hb-adm-eyebrow">ADMINISTRATION · GUIDES & TOURS</p>
        <h1 id="hb-admin-guides-title" className="hb-h1 hb-adm-title">
          Guides & Bookings
        </h1>
        <p className="hb-prose hb-adm-subtitle">
          Review guide applications, manage verified regional guides, and monitor traveler tour bookings.
        </p>
      </header>

      <div className="hb-adm-tabs" role="tablist" aria-label="Guide workspace tabs" style={{ marginBottom: '1rem' }}>
        {TOP_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            className={`hb-adm-tab${activeTab === t.key ? ' is-active' : ''}`}
            onClick={() =>
              updateParams({
                tab: t.key,
                status: t.key === 'bookings' ? 'ALL' : 'PENDING',
                page: 1,
              })
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="hb-adm-toolbar">
        {activeTab === 'applications' && (
          <div className="hb-adm-tabs" role="tablist" aria-label="Application status filter">
            {APP_STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                className={`hb-adm-tab${statusFilter === tab ? ' is-active' : ''}`}
                onClick={() => updateParams({ status: tab, page: 1 })}
              >
                {tab}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="hb-adm-tabs" role="tablist" aria-label="Booking status filter">
            {BOOKING_STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                className={`hb-adm-tab${statusFilter === tab ? ' is-active' : ''}`}
                onClick={() => updateParams({ status: tab, page: 1 })}
              >
                {tab}
              </button>
            ))}
          </div>
        )}

        {activeTab !== 'bookings' && (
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
              placeholder={activeTab === 'directory' ? 'Search verified guides...' : 'Search applicants...'}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="secondary">Search</Button>
          </form>
        )}
      </div>

      {actionError && <div className="hb-adm-alert hb-adm-alert--error" role="alert">{actionError}</div>}
      {actionSuccess && <div className="hb-adm-alert hb-adm-alert--success" role="status">{actionSuccess}</div>}

      {loadState === 'loading' && <div className="hb-adm-alert" role="status">Loading guide data...</div>}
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

      {loadState === 'ready' && activeTab === 'applications' && (
        <div className="hb-adm-list">
          {applications.length === 0 && <div className="hb-adm-alert">No guide applications found.</div>}
          {applications.map((app) => (
            <article
              key={app.id}
              className="hb-adm-panel"
              style={{
                borderColor: app.id === selectedAppId ? 'var(--hb-accent-gold)' : 'var(--hb-border-hairline)',
                cursor: 'pointer',
              }}
              onClick={() => setSelectedAppId(app.id)}
            >
              <div className="hb-adm-header__row">
                <div>
                  <h2 className="hb-adm-panel__title" style={{ marginBottom: '0.25rem' }}>
                    {app.applicant_name || `Applicant #${app.id}`}
                  </h2>
                  <p className="hb-adm-row__meta">
                    {app.applicant_email} · {app.district_name || 'Bangladesh'} · {formatOrderTimestamp(app.submitted_at || app.created_at)}
                  </p>
                </div>
                <span className="hb-adm-badge">{app.status}</span>
              </div>

              {selectedApp?.id === app.id && (
                <div className="hb-adm-detail-box">
                  <p className="hb-adm-row__meta" style={{ marginBottom: '0.5rem' }}>
                    Rate: {formatProductPrice(selectedApp.daily_rate)} / day · Experience: {selectedApp.experience_years ?? 0} yrs · Languages: {selectedApp.languages || '—'}
                  </p>
                  {selectedApp.bio && <p style={{ margin: '0 0 0.75rem' }}>{selectedApp.bio}</p>}
                  {selectedApp.status === 'PENDING' && (
                    <>
                      <textarea
                        className="hb-adm-textarea"
                        placeholder="Reviewer notes (optional)"
                        value={notesById[app.id] || ''}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setNotesById((prev) => ({ ...prev, [app.id]: e.target.value }))}
                      />
                      <div className="hb-adm-actions" style={{ marginTop: '0.75rem' }}>
                        <Button
                          type="button"
                          variant="brand"
                          disabled={submittingId === app.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReview(app, 'APPROVED');
                          }}
                        >
                          Approve
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={submittingId === app.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReview(app, 'REJECTED');
                          }}
                        >
                          Reject
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {loadState === 'ready' && activeTab === 'directory' && (
        <div className="hb-adm-list">
          {guides.length === 0 && <div className="hb-adm-alert">No verified guides found.</div>}
          {guides.map((g) => (
            <article key={g.id} className="hb-adm-row">
              <div className="hb-adm-row__main">
                <div className="hb-adm-row__info">
                  <h2 className="hb-adm-row__title">{g.full_name}</h2>
                  <p className="hb-adm-row__meta">
                    {g.email} · {g.district_name}, {g.division_name} · {g.languages}
                  </p>
                  <div className="hb-adm-badges">
                    <span className={`hb-adm-badge ${g.is_active ? 'hb-adm-badge--ok' : 'hb-adm-badge--danger'}`}>
                      {g.is_active ? 'Active' : 'Suspended'}
                    </span>
                    <span className="hb-adm-badge">{formatProductPrice(g.daily_rate)} / day</span>
                    <span className="hb-adm-badge">{g.bookings_count} bookings</span>
                  </div>
                </div>
              </div>
              <div className="hb-adm-actions">
                {confirmGuideId !== g.id ? (
                  <Button type="button" variant="secondary" onClick={() => setConfirmGuideId(g.id)}>
                    {g.is_active ? 'Suspend' : 'Reactivate'}
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="brand"
                      disabled={submittingId === `guide-${g.id}`}
                      onClick={() => handleToggleGuide(g)}
                    >
                      {g.is_active ? 'Confirm Suspend' : 'Confirm Reactivate'}
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => setConfirmGuideId(null)}>
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {loadState === 'ready' && activeTab === 'bookings' && (
        <div className="hb-adm-list">
          {bookings.length === 0 && <div className="hb-adm-alert">No guide bookings found.</div>}
          {bookings.map((b) => (
            <article key={b.id} className="hb-adm-row">
              <div className="hb-adm-row__main">
                <div className="hb-adm-row__info">
                  <h2 className="hb-adm-row__title">
                    Booking #{b.id} — {b.guide_name}
                  </h2>
                  <p className="hb-adm-row__meta">
                    Traveler: {b.traveler_name} ({b.traveler_email}) · {b.district_name} · {String(b.tour_start_date).slice(0, 10)} → {String(b.tour_end_date).slice(0, 10)}
                  </p>
                  <div className="hb-adm-badges">
                    <span className="hb-adm-badge">{b.status}</span>
                    <span className="hb-adm-badge">{b.guests_count} guests</span>
                    <span className="hb-adm-badge">{formatProductPrice(b.total_amount)}</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {loadState === 'ready' && (
        <div className="hb-adm-pagination">
          <span>{pagination.total} records · Page {page} of {totalPages}</span>
          <div className="hb-adm-actions">
            <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => updateParams({ page: page - 1 })}>
              Previous
            </Button>
            <Button type="button" variant="secondary" disabled={page >= totalPages} onClick={() => updateParams({ page: page + 1 })}>
              Next
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
