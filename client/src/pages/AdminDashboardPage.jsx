import CountUp from '../components/ui/CountUp.jsx';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { fetchAdminOverview } from '../services/adminService.js';
import Button from '../components/ui/Button.jsx';
import './AdminDashboardPage.css';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadOverview = useCallback(async (signal) => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await fetchAdminOverview({ signal });
      setOverview(data);
    } catch (error) {
      if (error?.name === 'AbortError') return;
      setErrorMessage(
        error?.message || 'Unable to load admin overview statistics.'
      );
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadOverview(controller.signal);
    return () => controller.abort();
  }, [loadOverview]);

  return (
    <section className="hb-admin-page" aria-labelledby="admin-heading">
      <div className="hb-admin-page__container">
        <div className="hb-admin-card">
          <p className="hb-eyebrow hb-admin-card__eyebrow">
            Protected Admin Route · Role: ADMIN
          </p>
          <h1 id="admin-heading" className="hb-h1 hb-admin-card__title">
            Admin Overview
          </h1>
          <p className="hb-prose hb-admin-card__subtitle">
            Authenticated as <strong>{user?.email}</strong>. Heritage curation
            and community moderation workflows are outside this authentication
            phase; this view verifies live server-side <code>ADMIN</code>{' '}
            authorization against <code>/api/admin/overview</code>.
          </p>

          {isLoading && (
            <div className="hb-admin-status" role="status">
              Loading archive overview metrics…
            </div>
          )}

          {!isLoading && errorMessage && (
            <div className="hb-admin-status hb-admin-status--error" role="alert">
              <p className="hb-prose">{errorMessage}</p>
              <Button
                type="button"
                variant="secondary"
                onClick={() => loadOverview()}
              >
                Retry
              </Button>
            </div>
          )}

          {!isLoading && !errorMessage && overview && (
            <div className="hb-admin-stats">
              <div className="hb-admin-stat">
                <span className="hb-mono hb-admin-stat__label">Users</span>
                <p className="hb-admin-stat__value"><CountUp value={overview.users_count} /></p>
                <p className="hb-admin-stat__detail">Registered accounts</p>
              </div>

              <div className="hb-admin-stat">
                <span className="hb-mono hb-admin-stat__label">Districts</span>
                <p className="hb-admin-stat__value">
                  <CountUp value={overview.districts_count} />
                </p>
                <p className="hb-admin-stat__detail">Indexed in archive</p>
              </div>

              <div className="hb-admin-stat">
                <span className="hb-mono hb-admin-stat__label">
                  Heritage Records
                </span>
                <p className="hb-admin-stat__value">
                  <CountUp value={overview.heritage_records_count} />
                </p>
                <p className="hb-admin-stat__detail">
                  {overview.published_heritage_count} published ·{' '}
                  {overview.draft_heritage_count} draft ·{' '}
                  {overview.archived_heritage_count} archived
                </p>
              </div>

              <div className="hb-admin-stat">
                <span className="hb-mono hb-admin-stat__label">
                  Community Posts
                </span>
                <p className="hb-admin-stat__value">
                  <CountUp value={overview.community_posts_count} />
                </p>
                <p className="hb-admin-stat__detail">
                  {overview.approved_community_posts_count} approved ·{' '}
                  {overview.pending_community_posts_count} pending
                </p>
              </div>

              <div className="hb-admin-stat">
                <span className="hb-mono hb-admin-stat__label">
                  Seller Applications
                </span>
                <p className="hb-admin-stat__value">
                  <CountUp value={overview.pending_seller_applications_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  pending review · {overview.approved_sellers_count ?? 0} approved
                </p>
              </div>

              <div className="hb-admin-stat">
                <span className="hb-mono hb-admin-stat__label">
                  Marketplace Orders
                </span>
                <p className="hb-admin-stat__value">
                  <CountUp value={overview.orders_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  {overview.pending_orders_count ?? 0} pending orders
                </p>
              </div>

              <div className="hb-admin-stat">
                <span className="hb-mono hb-admin-stat__label">
                  Guide Applications
                </span>
                <p className="hb-admin-stat__value">
                  <CountUp value={overview.pending_guide_applications_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  pending review · {overview.approved_guides_count ?? 0} verified
                </p>
              </div>

              <div className="hb-admin-stat">
                <span className="hb-mono hb-admin-stat__label">
                  Community Moderation
                </span>
                <p className="hb-admin-stat__value">
                  <CountUp value={overview.open_reports_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  open content reports · {overview.community_posts_count ?? 0} posts
                </p>
              </div>
            </div>
          )}

          <div className="hb-admin-actions">
            <Button variant="brand" to="/admin/sellers">
              Review Seller Applications
            </Button>
            <Button variant="secondary" to="/admin/orders">
              Manage Orders
            </Button>
            <Button variant="secondary" to="/admin/guides">
              Review Guide Applications
            </Button>
            <Button variant="secondary" to="/admin/community">
              Moderate Community
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => loadOverview()}
              disabled={isLoading}
            >
              Refresh Overview
            </Button>
            <Button variant="primary" to="/profile">
              View Profile
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
