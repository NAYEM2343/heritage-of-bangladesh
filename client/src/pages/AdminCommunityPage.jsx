import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import Button from '../components/ui/Button.jsx';
import {
  fetchAdminCommunityPostById,
  fetchAdminCommunityPosts,
  fetchAdminCommunityReports,
  moderateAdminCommunityPost,
  reviewAdminCommunityReport,
} from '../services/adminService.js';
import { formatOrderTimestamp } from '../services/orderService.js';
import './AdminCommunityPage.css';

const POST_STATUS_TABS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];
const REPORT_STATUS_TABS = ['OPEN', 'RESOLVED', 'DISMISSED', 'ALL'];
const PAGE_SIZE = 15;

export default function AdminCommunityPage() {
  const [activeTab, setActiveTab] = useState('posts');

  const [postStatusFilter, setPostStatusFilter] = useState('ALL');
  const [postSearchInput, setPostSearchInput] = useState('');
  const [postQuery, setPostQuery] = useState('');
  const [postPage, setPostPage] = useState(1);
  const [posts, setPosts] = useState([]);
  const [postPagination, setPostPagination] = useState({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
  });

  const [reportStatusFilter, setReportStatusFilter] = useState('OPEN');
  const [reportTargetType, setReportTargetType] = useState('ALL');
  const [reportPage, setReportPage] = useState(1);
  const [reports, setReports] = useState([]);
  const [reportPagination, setReportPagination] = useState({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
  });

  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [submittingId, setSubmittingId] = useState(null);
  const [confirmRemoveReportId, setConfirmRemoveReportId] = useState(null);
  const [expandedPostId, setExpandedPostId] = useState(null);
  const [expandedPostDetail, setExpandedPostDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  async function handleInspectPost(postId) {
    if (expandedPostId === postId) {
      setExpandedPostId(null);
      setExpandedPostDetail(null);
      return;
    }
    setExpandedPostId(postId);
    setExpandedPostDetail(null);
    setDetailLoading(true);
    try {
      const detail = await fetchAdminCommunityPostById(postId);
      setExpandedPostDetail(detail);
    } catch (err) {
      setActionError(err?.message || 'Unable to load full post details.');
      setExpandedPostId(null);
    } finally {
      setDetailLoading(false);
    }
  }

  const loadData = useCallback(
    async (signal) => {
      setLoadState('loading');
      setLoadError('');
      try {
        if (activeTab === 'posts') {
          const res = await fetchAdminCommunityPosts({
            moderation_status: postStatusFilter,
            q: postQuery,
            limit: PAGE_SIZE,
            offset: (postPage - 1) * PAGE_SIZE,
            signal,
          });
          setPosts(res.posts);
          setPostPagination(res.pagination);
        } else {
          const res = await fetchAdminCommunityReports({
            status: reportStatusFilter,
            target_type: reportTargetType,
            limit: PAGE_SIZE,
            offset: (reportPage - 1) * PAGE_SIZE,
            signal,
          });
          setReports(res.reports);
          setReportPagination(res.pagination);
        }
        setLoadState('ready');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setLoadError(err?.message || 'Unable to load moderation data.');
        setLoadState('error');
      }
    },
    [
      activeTab,
      postStatusFilter,
      postQuery,
      postPage,
      reportStatusFilter,
      reportTargetType,
      reportPage,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData, reloadKey]);

  async function handleModeratePost(postId, moderationStatus) {
    if (submittingId) return;
    setActionError('');
    setActionSuccess('');
    setSubmittingId(`post-${postId}`);
    try {
      await moderateAdminCommunityPost(postId, moderationStatus);
      setActionSuccess(
        `Updated post #${postId} moderation status to ${moderationStatus}.`
      );
      setReloadKey((k) => k + 1);
    } catch (err) {
      setActionError(err?.message || 'Unable to moderate post.');
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleReviewReport(reportId, decision, removeTarget = false) {
    if (submittingId) return;
    setActionError('');
    setActionSuccess('');
    setSubmittingId(`report-${reportId}`);
    try {
      await reviewAdminCommunityReport(reportId, {
        decision,
        remove_target: removeTarget,
      });
      setConfirmRemoveReportId(null);
      setActionSuccess(
        removeTarget
          ? `Report #${reportId} resolved and target content removed/hidden.`
          : `Report #${reportId} marked ${decision}.`
      );
      setReloadKey((k) => k + 1);
    } catch (err) {
      setActionError(err?.message || 'Unable to review report.');
    } finally {
      setSubmittingId(null);
    }
  }

  const activePagination =
    activeTab === 'posts' ? postPagination : reportPagination;
  const activePage = activeTab === 'posts' ? postPage : reportPage;
  const totalPages = Math.max(
    1,
    Math.ceil(
      (activePagination.total || 0) / (activePagination.limit || PAGE_SIZE)
    )
  );

  return (
    <section
      className="hb-admin-community"
      aria-labelledby="hb-admin-community-title"
    >
      <header className="hb-admin-community__header">
        <p className="hb-eyebrow hb-admin-community__eyebrow">
          ADMINISTRATION · COMMUNITY MODERATION
        </p>
        <h1
          id="hb-admin-community-title"
          className="hb-title-2 hb-admin-community__title"
        >
          Community Moderation &amp; Content Reports
        </h1>
        <p className="hb-admin-community__subtitle">
          Moderate discussion posts and review member-submitted reports.
          Self-moderation on your own submitted reports is blocked server-side.
        </p>

        <div className="hb-admin-community__mode-tabs" role="tablist" aria-label="Moderation view">
          <button
            id="admin-community-tab-posts"
            type="button"
            role="tab"
            aria-selected={activeTab === 'posts'}
            aria-controls="admin-community-tabpanel"
            className={`hb-admin-community__tab${
              activeTab === 'posts' ? ' hb-admin-community__tab--active' : ''
            }`}
            onClick={() => {
              setActiveTab('posts');
              setActionError('');
              setActionSuccess('');
            }}
          >
            Discussion Posts
          </button>
          <button
            id="admin-community-tab-reports"
            type="button"
            role="tab"
            aria-selected={activeTab === 'reports'}
            aria-controls="admin-community-tabpanel"
            className={`hb-admin-community__tab${
              activeTab === 'reports' ? ' hb-admin-community__tab--active' : ''
            }`}
            onClick={() => {
              setActiveTab('reports');
              setActionError('');
              setActionSuccess('');
            }}
          >
            Content Reports
          </button>
        </div>
      </header>

      <div
        id="admin-community-tabpanel"
        role="tabpanel"
        aria-labelledby={`admin-community-tab-${activeTab}`}
      >
      {activeTab === 'posts' ? (
        <div className="hb-admin-community__controls">
          <div className="hb-admin-community__mode-tabs">
            {POST_STATUS_TABS.map((status) => (
              <button
                key={status}
                type="button"
                className={`hb-admin-community__tab${
                  postStatusFilter === status
                    ? ' hb-admin-community__tab--active'
                    : ''
                }`}
                onClick={() => {
                  setPostStatusFilter(status);
                  setPostPage(1);
                }}
              >
                {status}
              </button>
            ))}
          </div>

          <form
            className="hb-admin-community__search-form"
            onSubmit={(e) => {
              e.preventDefault();
              setPostQuery(postSearchInput.trim());
              setPostPage(1);
            }}
          >
            <label htmlFor="admin-community-search" className="hb-sr-only">
              Search community posts
            </label>
            <input
              id="admin-community-search"
              type="search"
              aria-label="Search community posts"
              className="hb-admin-community__input"
              placeholder="Search post title, content, or author..."
              value={postSearchInput}
              onChange={(e) => setPostSearchInput(e.target.value)}
            />
            <Button type="submit" variant="primary">
              Search
            </Button>
            {postQuery && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setPostSearchInput('');
                  setPostQuery('');
                  setPostPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </form>
        </div>
      ) : (
        <div className="hb-admin-community__controls">
          <div className="hb-admin-community__mode-tabs">
            {REPORT_STATUS_TABS.map((status) => (
              <button
                key={status}
                type="button"
                className={`hb-admin-community__tab${
                  reportStatusFilter === status
                    ? ' hb-admin-community__tab--active'
                    : ''
                }`}
                onClick={() => {
                  setReportStatusFilter(status);
                  setReportPage(1);
                }}
              >
                {status}
              </button>
            ))}
          </div>

          <div>
            <label>
              <span className="hb-mono" style={{ marginRight: '0.75rem' }}>
                Target Type:
              </span>
              <select
                className="hb-admin-community__select"
                value={reportTargetType}
                onChange={(e) => {
                  setReportTargetType(e.target.value);
                  setReportPage(1);
                }}
              >
                <option value="ALL">All Types</option>
                <option value="POST">Posts Only</option>
                <option value="COMMENT">Comments Only</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {actionError && (
        <div
          className="hb-admin-community__alert hb-admin-community__alert--error"
          role="alert"
        >
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div
          className="hb-admin-community__alert hb-admin-community__alert--success"
          role="status"
        >
          {actionSuccess}
        </div>
      )}

      {loadState === 'loading' && (
        <div className="hb-admin-community__state" role="status">
          Loading {activeTab === 'posts' ? 'community posts' : 'content reports'}
          ...
        </div>
      )}

      {loadState === 'error' && (
        <div className="hb-admin-community__state" role="alert">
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

      {loadState === 'ready' && activeTab === 'posts' && (
        <>
          {posts.length === 0 ? (
            <div className="hb-admin-community__state">
              No discussion posts found for the selected filter.
            </div>
          ) : (
            <div className="hb-admin-community__list">
              {posts.map((post) => (
                <article key={post.id} className="hb-admin-mod-card">
                  <div className="hb-admin-mod-card__top">
                    <div>
                      <h2 className="hb-title-3 hb-admin-mod-card__title">
                        {post.title}
                      </h2>
                      <div
                        className="hb-mono"
                        style={{ color: 'var(--hb-text-secondary)' }}
                      >
                        Post #{post.id} by{' '}
                        <Link to={`/community/members/${post.user_id}`}>
                          {post.author_name || `User #${post.user_id}`}
                        </Link>{' '}
                        · {formatOrderTimestamp(post.created_at)} ·{' '}
                        {post.like_count ?? 0} likes · {post.comment_count ?? 0}{' '}
                        comments
                      </div>
                    </div>
                    <span
                      className={`hb-admin-mod-card__badge hb-admin-mod-card__badge--${(
                        post.moderation_status || 'APPROVED'
                      ).toLowerCase()}`}
                    >
                      {post.moderation_status}
                    </span>
                  </div>

                  <p className="hb-admin-mod-card__body">{post.content}</p>

                  {expandedPostId === post.id && (
                    <div
                      style={{
                        padding: '0.875rem',
                        marginBottom: '0.75rem',
                        border: '1px solid var(--hb-border-hairline)',
                        background: 'var(--hb-bg-secondary)',
                      }}
                    >
                      {detailLoading && <p className="hb-mono">Loading full post details...</p>}
                      {!detailLoading && expandedPostDetail && (
                        <>
                          <p style={{ margin: '0 0 0.5rem', whiteSpace: 'pre-wrap' }}>
                            {expandedPostDetail.content}
                          </p>
                          {Array.isArray(expandedPostDetail.images) &&
                            expandedPostDetail.images.length > 0 && (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                {expandedPostDetail.images.map((img) => (
                                  <img
                                    key={img.id}
                                    src={img.image_url}
                                    alt={img.caption || expandedPostDetail.title}
                                    style={{ width: 112, height: 80, objectFit: 'cover', border: '1px solid var(--hb-border-hairline)' }}
                                  />
                                ))}
                              </div>
                            )}
                          {Array.isArray(expandedPostDetail.comments) &&
                            expandedPostDetail.comments.length > 0 && (
                              <div>
                                <p className="hb-mono" style={{ margin: '0.5rem 0 0.25rem' }}>
                                  Comments ({expandedPostDetail.comments.length})
                                </p>
                                {expandedPostDetail.comments.map((c) => (
                                  <p key={c.id} style={{ margin: '0.25rem 0', fontSize: '0.875rem' }}>
                                    <strong>{c.author_name}:</strong> {c.comment_text}
                                  </p>
                                ))}
                              </div>
                            )}
                        </>
                      )}
                    </div>
                  )}

                  <div className="hb-admin-mod-card__actions">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => handleInspectPost(post.id)}
                    >
                      {expandedPostId === post.id ? 'Hide Details' : 'Inspect Post'}
                    </Button>
                    {post.moderation_status === 'APPROVED' && (
                      <Button variant="secondary" to={`/community/${post.id}`}>
                        View Public Post
                      </Button>
                    )}
                    {post.moderation_status !== 'APPROVED' && (
                      <Button
                        type="button"
                        variant="brand"
                        disabled={Boolean(submittingId)}
                        onClick={() => handleModeratePost(post.id, 'APPROVED')}
                      >
                        Approve
                      </Button>
                    )}
                    {post.moderation_status !== 'REJECTED' && (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={Boolean(submittingId)}
                        onClick={() => handleModeratePost(post.id, 'REJECTED')}
                      >
                        Hide / Reject
                      </Button>
                    )}
                    {post.moderation_status !== 'PENDING' && (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={Boolean(submittingId)}
                        onClick={() => handleModeratePost(post.id, 'PENDING')}
                      >
                        Set Pending
                      </Button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {loadState === 'ready' && activeTab === 'reports' && (
        <>
          {reports.length === 0 ? (
            <div className="hb-admin-community__state">
              No content reports match the {reportStatusFilter} filter.
            </div>
          ) : (
            <div className="hb-admin-community__list">
              {reports.map((report) => {
                const isBusy = submittingId === `report-${report.id}`;
                return (
                  <article key={report.id} className="hb-admin-mod-card">
                    <div className="hb-admin-mod-card__top">
                      <div>
                        <h2 className="hb-title-3 hb-admin-mod-card__title">
                          {report.target_type} Report #{report.id} (Target #
                          {report.target_id})
                        </h2>
                        <div
                          className="hb-mono"
                          style={{ color: 'var(--hb-text-secondary)' }}
                        >
                          Reported by {report.reporter_name || `User #${report.reporter_user_id}`}{' '}
                          · {formatOrderTimestamp(report.created_at)}
                        </div>
                      </div>
                      <span
                        className={`hb-admin-mod-card__badge hb-admin-mod-card__badge--${(
                          report.status || 'OPEN'
                        ).toLowerCase()}`}
                      >
                        {report.status}
                      </span>
                    </div>

                    <p style={{ margin: '0 0 0.5rem 0' }}>
                      <strong>Reason:</strong> {report.reason}
                    </p>

                    {report.target_type === 'POST' && report.post_title && (
                      <p className="hb-admin-mod-card__body">
                        <strong>Target Post:</strong> {report.post_title} (
                        {report.post_moderation_status})
                      </p>
                    )}

                    {report.target_type === 'COMMENT' && (
                      <p className="hb-admin-mod-card__body">
                        <strong>Target Comment:</strong>{' '}
                        {report.comment_excerpt || '(Original comment removed)'}
                      </p>
                    )}

                    {report.reviewed_at && (
                      <p
                        className="hb-mono"
                        style={{ color: 'var(--hb-text-secondary)' }}
                      >
                        Reviewed {formatOrderTimestamp(report.reviewed_at)}
                        {report.reviewer_name ? ` by ${report.reviewer_name}` : ''}
                      </p>
                    )}

                    <div className="hb-admin-mod-card__actions">
                      {report.target_type === 'POST' &&
                        report.post_moderation_status === 'APPROVED' && (
                          <Button
                            variant="secondary"
                            to={`/community/${report.target_id}`}
                          >
                            View Post
                          </Button>
                        )}
                      {report.target_type === 'COMMENT' &&
                        report.comment_post_id && (
                          <Button
                            variant="secondary"
                            to={`/community/${report.comment_post_id}`}
                          >
                            View Thread
                          </Button>
                        )}

                      {report.status === 'OPEN' &&
                        (report.is_self_report ? (
                          <span
                            className="hb-mono"
                            style={{ color: 'var(--hb-status-caution)' }}
                          >
                            Self-moderation disabled: another administrator must
                            review this report.
                          </span>
                        ) : (
                          <>
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={Boolean(submittingId)}
                              onClick={() =>
                                handleReviewReport(report.id, 'DISMISSED', false)
                              }
                            >
                              {isBusy ? 'Saving...' : 'Dismiss Report'}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={Boolean(submittingId)}
                              onClick={() =>
                                handleReviewReport(report.id, 'RESOLVED', false)
                              }
                            >
                              Resolve (Keep Content)
                            </Button>

                            {confirmRemoveReportId !== report.id ? (
                              <Button
                                type="button"
                                variant="primary"
                                disabled={Boolean(submittingId)}
                                onClick={() => setConfirmRemoveReportId(report.id)}
                              >
                                {report.target_type === 'POST'
                                  ? 'Resolve & Hide Post'
                                  : 'Resolve & Delete Comment'}
                              </Button>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  variant="primary"
                                  disabled={Boolean(submittingId)}
                                  onClick={() =>
                                    handleReviewReport(report.id, 'RESOLVED', true)
                                  }
                                >
                                  {isBusy ? 'Removing...' : 'Confirm Action'}
                                </Button>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  disabled={Boolean(submittingId)}
                                  onClick={() => setConfirmRemoveReportId(null)}
                                >
                                  Cancel
                                </Button>
                              </>
                            )}
                          </>
                        ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {loadState === 'ready' && totalPages > 1 && (
        <nav
          className="hb-admin-community__pagination"
          aria-label="Moderation pagination"
        >
          <Button
            type="button"
            variant="secondary"
            disabled={activePage <= 1}
            onClick={() =>
              activeTab === 'posts'
                ? setPostPage((p) => Math.max(1, p - 1))
                : setReportPage((p) => Math.max(1, p - 1))
            }
          >
            Previous
          </Button>
          <span className="hb-mono">
            Page {activePage} of {totalPages}
          </span>
          <Button
            type="button"
            variant="secondary"
            disabled={activePage >= totalPages}
            onClick={() =>
              activeTab === 'posts'
                ? setPostPage((p) => p + 1)
                : setReportPage((p) => p + 1)
            }
          >
            Next
          </Button>
        </nav>
      )}
      </div>
    </section>
  );
}
