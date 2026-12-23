import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import Button from '../components/ui/Button.jsx';
import {
  fetchAdminSellerApplicationById,
  fetchAdminSellerApplications,
  reviewAdminSellerApplication,
  toggleAdminSellerActive,
} from '../services/adminService.js';
import './AdminSellersPage.css';

const STATUS_TABS = ['PENDING', 'APPROVED', 'REJECTED', 'ALL'];
const PAGE_SIZE = 15;

function formatDateTime(value) {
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

export default function AdminSellersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || 'PENDING';
  const searchQuery = searchParams.get('q') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const setStatusFilter = (nextStatus) => {
    const next = new URLSearchParams(searchParams);
    if (!nextStatus || nextStatus === 'PENDING') next.delete('status');
    else next.set('status', nextStatus);
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const setSearchQuery = (nextQuery) => {
    const next = new URLSearchParams(searchParams);
    if (!nextQuery) next.delete('q');
    else next.set('q', nextQuery);
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const setPage = (nextPageOrFn) => {
    const val = typeof nextPageOrFn === 'function' ? nextPageOrFn(page) : nextPageOrFn;
    const safe = Math.max(1, Number(val) || 1);
    const next = new URLSearchParams(searchParams);
    if (safe <= 1) next.delete('page');
    else next.set('page', String(safe));
    setSearchParams(next, { replace: true });
  };

  const [searchInput, setSearchInput] = useState(searchQuery);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [confirmToggleShop, setConfirmToggleShop] = useState(false);
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
  });
  const [selectedId, setSelectedId] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [actionStatus, setActionStatus] = useState({ type: '', message: '' });
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const loadApplications = useCallback(
    (signal) => {
      setStatus('loading');
      setErrorMessage('');

      fetchAdminSellerApplications({
        status: statusFilter,
        q: searchQuery,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
        signal,
      })
        .then((res) => {
          if (signal?.aborted) return;
          const items = res.applications || [];
          setApplications(items);
          setPagination({
            total: res.pagination?.total ?? items.length,
            limit: res.pagination?.limit ?? PAGE_SIZE,
            offset: res.pagination?.offset ?? (page - 1) * PAGE_SIZE,
          });
          setSelectedId((prev) =>
            items.some((item) => item.id === prev) ? prev : items[0]?.id ?? null
          );
          setStatus('ready');
        })
        .catch((error) => {
          if (signal?.aborted || error?.name === 'AbortError') return;
          setApplications([]);
          setSelectedId(null);
          setErrorMessage(
            error?.message || 'Unable to load seller applications.'
          );
          setStatus('error');
        });
    },
    [statusFilter, searchQuery, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadApplications(controller.signal);
    return () => controller.abort();
  }, [loadApplications, reloadCount]);

  useEffect(() => {
    if (!selectedId) {
      setSelectedDetail(null);
      setConfirmToggleShop(false);
      return undefined;
    }
    const controller = new AbortController();
    setConfirmToggleShop(false);
    fetchAdminSellerApplicationById(selectedId, { signal: controller.signal })
      .then((detail) => {
        if (!controller.signal.aborted) setSelectedDetail(detail);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [selectedId, reloadCount]);

  const selectedApplication =
    selectedDetail && selectedDetail.id === selectedId
      ? selectedDetail
      : applications.find((item) => item.id === selectedId) || null;

  async function handleToggleSellerShop() {
    const sellerId = selectedApplication?.seller_id;
    if (!sellerId || isSubmittingDecision) return;
    setIsSubmittingDecision(true);
    setActionStatus({ type: '', message: '' });
    try {
      const nextActive = !(selectedApplication.seller_is_active === 1 || selectedApplication.seller_is_active === true);
      await toggleAdminSellerActive(sellerId, nextActive);
      setConfirmToggleShop(false);
      setActionStatus({
        type: 'success',
        message: `Shop marked ${nextActive ? 'ACTIVE' : 'SUSPENDED'}.`,
      });
      setReloadCount((c) => c + 1);
    } catch (err) {
      setActionStatus({
        type: 'error',
        message: err?.message || 'Unable to update shop status.',
      });
    } finally {
      setIsSubmittingDecision(false);
    }
  }

  const totalPages = Math.max(
    1,
    Math.ceil((pagination.total || 0) / (pagination.limit || PAGE_SIZE))
  );
  const startItem = pagination.total === 0 ? 0 : pagination.offset + 1;
  const endItem = Math.min(
    pagination.total,
    pagination.offset + applications.length
  );

  function handleSearchSubmit(event) {
    event.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  }

  async function handleDecision(decision) {
    if (!selectedApplication || isSubmittingDecision) return;

    setIsSubmittingDecision(true);
    setActionStatus({ type: '', message: '' });

    try {
      const result = await reviewAdminSellerApplication(
        selectedApplication.id,
        { decision, notes: reviewNotes }
      );
      setReviewNotes('');
      setActionStatus({
        type: 'success',
        message:
          result?.message ||
          `Application ${decision.toLowerCase()} successfully.`,
      });
      setReloadCount((c) => c + 1);
    } catch (error) {
      setActionStatus({
        type: 'error',
        message: error?.message || 'Failed to record verification decision.',
      });
    } finally {
      setIsSubmittingDecision(false);
    }
  }

  return (
    <section
      className="hb-admin-sellers"
      aria-labelledby="admin-sellers-heading"
    >
      <div className="hb-admin-sellers__container">
        <header className="hb-admin-sellers__header">
          <p className="hb-eyebrow hb-admin-sellers__eyebrow">
            Marketplace Administration · Role: ADMIN
          </p>
          <h1 id="admin-sellers-heading" className="hb-h1 hb-admin-sellers__title">
            Seller Verification Review
          </h1>
          <p className="hb-prose hb-admin-sellers__subtitle">
            Inspect marketplace seller applications, verify business
            registration references, and record transactional approval or
            rejection decisions.
          </p>
        </header>

        <div className="hb-admin-sellers__toolbar">
          <div
            className="hb-admin-sellers__tabs"
            role="group"
            aria-label="Filter applications by status"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`hb-admin-sellers__tab${
                  statusFilter === tab ? ' hb-admin-sellers__tab--active' : ''
                }`}
                onClick={() => {
                  setActionStatus({ type: '', message: '' });
                  setStatusFilter(tab);
                  setPage(1);
                }}
                aria-pressed={statusFilter === tab}
              >
                {tab}
              </button>
            ))}
          </div>

          <form
            className="hb-admin-sellers__search"
            onSubmit={handleSearchSubmit}
          >
            <label htmlFor="admin-seller-search" className="hb-sr-only">
              Search seller applications
            </label>
            <input
              id="admin-seller-search"
              type="search"
              className="hb-admin-sellers__search-input"
              placeholder="Search by shop name, applicant, or registration ref…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="brand">
              Search
            </Button>
            {searchQuery && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </form>
        </div>

        {actionStatus.message && (
          <div
            className={`hb-admin-sellers__feedback hb-admin-sellers__feedback--${actionStatus.type}`}
            role={actionStatus.type === 'error' ? 'alert' : 'status'}
          >
            {actionStatus.message}
          </div>
        )}

        {status === 'loading' && (
          <div className="hb-admin-sellers__state" role="status">
            Loading seller verification applications…
          </div>
        )}

        {status === 'error' && (
          <div className="hb-admin-sellers__state" role="alert">
            <p className="hb-prose">{errorMessage}</p>
            <Button
              type="button"
              variant="brand"
              onClick={() => setReloadCount((c) => c + 1)}
            >
              Retry
            </Button>
          </div>
        )}

        {status === 'ready' && applications.length === 0 && (
          <div className="hb-admin-sellers__state" role="status">
            <h2 className="hb-h2">No seller applications found</h2>
            <p className="hb-prose">
              There are currently no {statusFilter === 'ALL' ? '' : `${statusFilter} `}
              seller verification applications matching this view.
            </p>
          </div>
        )}

        {status === 'ready' && applications.length > 0 && (
          <>
            <div className="hb-admin-sellers__grid">
              <div
                className="hb-admin-sellers__list"
                role="list"
                aria-label="Seller verification applications"
              >
                {applications.map((item) => {
                  const isSelected = item.id === selectedApplication?.id;
                  return (
                    <div key={item.id} role="listitem">
                      <button
                        type="button"
                        className={`hb-admin-seller-item${
                          isSelected ? ' hb-admin-seller-item--selected' : ''
                        }`}
                        aria-current={isSelected ? 'true' : undefined}
                        onClick={() => {
                          setSelectedId(item.id);
                          setReviewNotes('');
                          setActionStatus({ type: '', message: '' });
                        }}
                      >
                        <div className="hb-admin-seller-item__top">
                          <h2 className="hb-h3 hb-admin-seller-item__shop">
                            {item.shop_name}
                          </h2>
                          <span className="hb-mono">{item.status}</span>
                        </div>
                        <p className="hb-admin-seller-item__meta">
                          Applicant: {item.applicant_name || 'Unknown'} ·{' '}
                          {item.origin_district_name}
                        </p>
                      </button>
                    </div>
                  );
                })}
              </div>

            {selectedApplication && (
              <div className="hb-admin-sellers__detail">
                <p className="hb-eyebrow hb-admin-sellers__eyebrow">
                  Application #{selectedApplication.id} ·{' '}
                  {selectedApplication.status}
                </p>
                <h2 className="hb-h2 hb-admin-sellers__title">
                  {selectedApplication.shop_name}
                </h2>

                <div className="hb-admin-sellers__detail-meta">
                  <div className="hb-admin-sellers__meta-box">
                    <span className="hb-mono hb-admin-sellers__meta-label">
                      Applicant Name
                    </span>
                    <p className="hb-admin-sellers__meta-value">
                      {selectedApplication.applicant_name || 'Unavailable'}
                    </p>
                  </div>

                  <div className="hb-admin-sellers__meta-box">
                    <span className="hb-mono hb-admin-sellers__meta-label">
                      Origin District
                    </span>
                    <p className="hb-admin-sellers__meta-value">
                      {[
                        selectedApplication.origin_district_name,
                        selectedApplication.origin_division_name,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>

                  <div className="hb-admin-sellers__meta-box">
                    <span className="hb-mono hb-admin-sellers__meta-label">
                      Business Registration Ref
                    </span>
                    <p className="hb-admin-sellers__meta-value">
                      {selectedApplication.business_registration_ref}
                    </p>
                  </div>

                  <div className="hb-admin-sellers__meta-box">
                    <span className="hb-mono hb-admin-sellers__meta-label">
                      Submitted
                    </span>
                    <p className="hb-admin-sellers__meta-value">
                      {formatDateTime(selectedApplication.submitted_at)}
                    </p>
                  </div>

                  {selectedApplication.description && (
                    <div className="hb-admin-sellers__meta-box">
                      <span className="hb-mono hb-admin-sellers__meta-label">
                        Shop Description
                      </span>
                      <p className="hb-admin-sellers__meta-value">
                        {selectedApplication.description}
                      </p>
                    </div>
                  )}

                  {selectedApplication.notes && (
                    <div className="hb-admin-sellers__meta-box">
                      <span className="hb-mono hb-admin-sellers__meta-label">
                        Notes
                      </span>
                      <p className="hb-admin-sellers__meta-value">
                        {selectedApplication.notes}
                      </p>
                    </div>
                  )}

                  {selectedApplication.reviewed_at && (
                    <div className="hb-admin-sellers__meta-box">
                      <span className="hb-mono hb-admin-sellers__meta-label">
                        Reviewed
                      </span>
                      <p className="hb-admin-sellers__meta-value">
                        {formatDateTime(selectedApplication.reviewed_at)}
                        {selectedApplication.reviewer_name
                          ? ` by ${selectedApplication.reviewer_name}`
                          : ''}
                      </p>
                    </div>
                  )}
                </div>

                {selectedApplication.status === 'PENDING' && (
                  <>
                    {selectedApplication.is_self_application ? (
                      <div
                        className="hb-admin-sellers__feedback hb-admin-sellers__feedback--error"
                        role="status"
                      >
                        Self-review blocked: administrators cannot approve or
                        reject their own seller application.
                      </div>
                    ) : (
                      <>
                        <label
                          htmlFor="admin-review-notes"
                          className="hb-admin-sellers__notes-label"
                        >
                          Decision notes (optional)
                        </label>
                        <textarea
                          id="admin-review-notes"
                          className="hb-admin-sellers__notes-input"
                          maxLength={1000}
                          placeholder="Add approval confirmation or rejection reason…"
                          value={reviewNotes}
                          onChange={(e) => setReviewNotes(e.target.value)}
                          disabled={isSubmittingDecision}
                        />
                        <div className="hb-admin-sellers__actions">
                          <Button
                            type="button"
                            variant="brand"
                            onClick={() => handleDecision('APPROVED')}
                            disabled={isSubmittingDecision}
                          >
                            {isSubmittingDecision
                              ? 'Recording…'
                              : 'Approve & Grant SELLER Role'}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => handleDecision('REJECTED')}
                            disabled={isSubmittingDecision}
                          >
                            Reject Application
                          </Button>
                        </div>
                      </>
                    )}
                  </>
                )}

                {selectedApplication.status === 'APPROVED' && selectedApplication.seller_id && (
                  <div className="hb-admin-sellers__actions" style={{ marginTop: '1rem' }}>
                    {!confirmToggleShop ? (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={isSubmittingDecision}
                        onClick={() => setConfirmToggleShop(true)}
                      >
                        {selectedApplication.seller_is_active === 0 ? 'Reactivate Shop' : 'Suspend Shop'}
                      </Button>
                    ) : (
                      <>
                        <Button
                          type="button"
                          variant="brand"
                          disabled={isSubmittingDecision}
                          onClick={handleToggleSellerShop}
                        >
                          {selectedApplication.seller_is_active === 0
                            ? 'Confirm Reactivate'
                            : 'Confirm Suspend'}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setConfirmToggleShop(false)}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <nav
            className="hb-admin-sellers__pagination"
            aria-label="Seller applications pagination"
          >
            <span className="hb-mono hb-admin-sellers__pagination-info">
              Showing {startItem}–{endItem} of {pagination.total}
            </span>
            {totalPages > 1 && (
              <div className="hb-admin-sellers__pagination-controls">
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
    </section>
  );
}
