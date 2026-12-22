import { useCallback, useEffect, useState } from 'react';
import Button from '../components/ui/Button.jsx';
import {
  fetchAdminGuideApplications,
  reviewAdminGuideApplication,
} from '../services/adminService.js';
import { formatProductPrice } from '../services/productService.js';
import { formatOrderTimestamp } from '../services/orderService.js';
import './AdminGuidesPage.css';

const STATUS_TABS = ['PENDING', 'APPROVED', 'REJECTED', 'ALL'];
const PAGE_SIZE = 15;

export default function AdminGuidesPage() {
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);

  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
  });
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [notesById, setNotesById] = useState({});
  const [submittingId, setSubmittingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const loadApplications = useCallback(
    async (signal) => {
      setLoadState('loading');
      setLoadError('');
      try {
        const result = await fetchAdminGuideApplications({
          status: statusFilter,
          q: appliedQuery,
          limit: PAGE_SIZE,
          offset: (page - 1) * PAGE_SIZE,
          signal,
        });
        setApplications(result.applications);
        setPagination(result.pagination);
        setLoadState('ready');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setLoadError(err?.message || 'Unable to load guide applications.');
        setLoadState('error');
      }
    },
    [statusFilter, appliedQuery, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadApplications(controller.signal);
    return () => controller.abort();
  }, [loadApplications, reloadKey]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    setAppliedQuery(searchInput.trim());
    setPage(1);
  }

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

  const totalPages = Math.max(
    1,
    Math.ceil((pagination.total || 0) / (pagination.limit || PAGE_SIZE))
  );

  return (
    <section
      className="hb-admin-guides"
      aria-labelledby="hb-admin-guides-title"
    >
      <header className="hb-admin-guides__header">
        <p className="hb-eyebrow hb-admin-guides__eyebrow">
          ADMINISTRATION · GUIDE VERIFICATION
        </p>
        <h1 id="hb-admin-guides-title" className="hb-title-2 hb-admin-guides__title">
          Guide Applications Review
        </h1>
        <p className="hb-admin-guides__subtitle">
          Verify applicant credentials, regional details, and approve or reject
          pending guide requests. Self-review is blocked server-side.
        </p>
      </header>

      <div className="hb-admin-guides__controls">
        <div className="hb-admin-guides__tabs" role="tablist" aria-label="Application status filter">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              id={`admin-guides-tab-${tab.toLowerCase()}`}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab}
              aria-controls="admin-guides-tabpanel"
              className={`hb-admin-guides__tab${
                statusFilter === tab ? ' hb-admin-guides__tab--active' : ''
              }`}
              onClick={() => {
                setStatusFilter(tab);
                setPage(1);
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        <form
          className="hb-admin-guides__search-form"
          onSubmit={handleSearchSubmit}
        >
          <label htmlFor="admin-guides-search" className="hb-sr-only">
            Search guide applications
          </label>
          <input
            id="admin-guides-search"
            type="search"
            aria-label="Search guide applications"
            className="hb-admin-guides__input"
            placeholder="Search by applicant name, district, or document reference..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Button type="submit" variant="primary">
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

      {actionError && (
        <div
          className="hb-admin-guides__alert hb-admin-guides__alert--error"
          role="alert"
        >
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div
          className="hb-admin-guides__alert hb-admin-guides__alert--success"
          role="status"
        >
          {actionSuccess}
        </div>
      )}

      <div
        id="admin-guides-tabpanel"
        role="tabpanel"
        aria-labelledby={`admin-guides-tab-${statusFilter.toLowerCase()}`}
      >
        {loadState === 'loading' && (
        <div className="hb-admin-guides__state" role="status">
          Loading guide verification applications...
        </div>
      )}

      {loadState === 'error' && (
        <div className="hb-admin-guides__state" role="alert">
          <p style={{ marginTop: 0 }}>{loadError}</p>
          <Button
            type="button"
            variant="primary"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Try Again
          </Button>
        </div>
      )}

      {loadState === 'ready' && applications.length === 0 && (
        <div className="hb-admin-guides__state">
          No guide applications match the {statusFilter} filter.
        </div>
      )}

      {loadState === 'ready' && applications.length > 0 && (
        <>
          <div className="hb-admin-guides__list">
            {applications.map((app) => (
              <article key={app.id} className="hb-admin-guide-card">
                <div className="hb-admin-guide-card__top">
                  <div>
                    <h2 className="hb-title-3 hb-admin-guide-card__name">
                      {app.applicant_name || `Applicant #${app.guide_id}`}
                    </h2>
                    <span
                      className="hb-mono"
                      style={{ color: 'var(--hb-text-secondary)' }}
                    >
                      Application #{app.id} · Guide #{app.guide_id} ·{' '}
                      {app.district_name}
                      {app.division_name ? `, ${app.division_name}` : ''}
                    </span>
                  </div>
                  <span
                    className={`hb-admin-guide-card__badge hb-admin-guide-card__badge--${(
                      app.status || 'PENDING'
                    ).toLowerCase()}`}
                  >
                    {app.status}
                  </span>
                </div>

                <dl className="hb-admin-guide-card__meta">
                  <div>
                    <dt className="hb-mono hb-admin-guide-card__label">
                      Daily Rate
                    </dt>
                    <dd className="hb-admin-guide-card__value">
                      {formatProductPrice(app.daily_rate)} / day
                    </dd>
                  </div>
                  <div>
                    <dt className="hb-mono hb-admin-guide-card__label">
                      Experience &amp; Languages
                    </dt>
                    <dd className="hb-admin-guide-card__value">
                      {app.experience_years} yrs · {app.languages}
                    </dd>
                  </div>
                  <div>
                    <dt className="hb-mono hb-admin-guide-card__label">
                      Credential Reference
                    </dt>
                    <dd className="hb-admin-guide-card__value">
                      {app.document_reference || 'None'}
                    </dd>
                  </div>
                  <div>
                    <dt className="hb-mono hb-admin-guide-card__label">
                      Submitted
                    </dt>
                    <dd className="hb-admin-guide-card__value">
                      {formatOrderTimestamp(app.submitted_at)}
                    </dd>
                  </div>
                  {app.reviewed_at && (
                    <div>
                      <dt className="hb-mono hb-admin-guide-card__label">
                        Reviewed
                      </dt>
                      <dd className="hb-admin-guide-card__value">
                        {formatOrderTimestamp(app.reviewed_at)}
                        {app.reviewer_name ? ` by ${app.reviewer_name}` : ''}
                      </dd>
                    </div>
                  )}
                  {app.notes && (
                    <div>
                      <dt className="hb-mono hb-admin-guide-card__label">
                        Notes
                      </dt>
                      <dd className="hb-admin-guide-card__value">{app.notes}</dd>
                    </div>
                  )}
                </dl>

                <p className="hb-admin-guide-card__bio">{app.bio}</p>

                {Array.isArray(app.expertise) && app.expertise.length > 0 && (
                  <p
                    className="hb-mono"
                    style={{ color: 'var(--hb-text-secondary)' }}
                  >
                    Specialties:{' '}
                    {app.expertise
                      .map((item) =>
                        item.district_name
                          ? `${item.specialty} (${item.district_name})`
                          : item.specialty
                      )
                      .join(' · ')}
                  </p>
                )}

                {app.status === 'PENDING' && (
                  <div className="hb-admin-guide-card__review">
                    {app.is_self_application ? (
                      <p
                        className="hb-mono"
                        style={{ color: 'var(--hb-status-caution)' }}
                      >
                        Self-review disabled: another administrator must review
                        this application.
                      </p>
                    ) : (
                      <>
                        <input
                          type="text"
                          className="hb-admin-guides__input"
                          placeholder="Optional verification review notes..."
                          value={notesById[app.id] || ''}
                          onChange={(e) =>
                            setNotesById((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          maxLength={1000}
                        />
                        <div className="hb-admin-guide-card__actions">
                          <Button
                            type="button"
                            variant="brand"
                            disabled={Boolean(submittingId)}
                            onClick={() => handleReview(app, 'APPROVED')}
                          >
                            {submittingId === app.id
                              ? 'Processing...'
                              : 'Approve & Grant GUIDE Role'}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={Boolean(submittingId)}
                            onClick={() => handleReview(app, 'REJECTED')}
                          >
                            Reject Application
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              className="hb-admin-guides__pagination"
              aria-label="Guide applications pagination"
            >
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
            </nav>
          )}
        </>
      )}
      </div>
    </section>
  );
}
