import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { fetchAdminOverview } from '../services/adminService.js';
import Button from '../components/ui/Button.jsx';
import ArchivalCountUp from '../components/motion/ArchivalCountUp.jsx';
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
            Authenticated as <strong>{user?.email}</strong>. Monitor platform
            totals and manage seller verification, guide applications,
            marketplace orders, and community moderation.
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
              <Link to="/admin/users" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">Users</span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.users_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">Registered accounts</p>
              </Link>

              <Link to="/admin/destinations" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">Destinations</span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.destinations_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  {overview.published_destinations_count ?? 0} published ·{' '}
                  {overview.districts_count ?? 0} districts
                </p>
              </Link>

              <Link to="/admin/heritage" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">
                  Heritage Records
                </span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.heritage_records_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  {overview.published_heritage_count} published ·{' '}
                  {overview.draft_heritage_count} draft ·{' '}
                  {overview.archived_heritage_count} archived
                </p>
              </Link>

              <Link to="/admin/products" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">Products</span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.products_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  {overview.published_products_count ?? 0} published listings
                </p>
              </Link>

              <Link to="/admin/community" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">
                  Community Posts
                </span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.community_posts_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  {overview.approved_community_posts_count} approved ·{' '}
                  {overview.pending_community_posts_count} pending
                </p>
              </Link>

              <Link to="/admin/sellers" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">
                  Seller Applications
                </span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.pending_seller_applications_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  pending review · {overview.approved_sellers_count ?? 0} approved
                </p>
              </Link>

              <Link to="/admin/orders" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">
                  Marketplace Orders
                </span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.orders_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  {overview.pending_orders_count ?? 0} pending orders
                </p>
              </Link>

              <Link to="/admin/guides" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">
                  Guide Applications
                </span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.pending_guide_applications_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  pending review · {overview.approved_guides_count ?? 0} verified
                </p>
              </Link>

              <Link to="/admin/guides?tab=bookings" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">
                  Guide Bookings
                </span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.guide_bookings_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  {overview.pending_guide_bookings_count ?? 0} pending requests
                </p>
              </Link>

              <Link to="/admin/community?tab=reports" className="hb-admin-stat hb-admin-stat--link">
                <span className="hb-mono hb-admin-stat__label">
                  Community Moderation
                </span>
                <p className="hb-admin-stat__value">
                  <ArchivalCountUp value={overview.open_reports_count ?? 0} />
                </p>
                <p className="hb-admin-stat__detail">
                  open content reports · {overview.community_posts_count ?? 0} posts
                </p>
              </Link>
            </div>
          )}

          <div className="hb-admin-actions">
            <Button variant="brand" to="/admin/heritage">
              Manage Heritage
            </Button>
            <Button variant="secondary" to="/admin/destinations">
              Manage Destinations
            </Button>
            <Button variant="secondary" to="/admin/products">
              Manage Products
            </Button>
            <Button variant="secondary" to="/admin/users">
              Manage Users
            </Button>
            <Button variant="secondary" to="/admin/sellers">
              Sellers
            </Button>
            <Button variant="secondary" to="/admin/orders">
              Orders
            </Button>
            <Button variant="secondary" to="/admin/guides">
              Guides & Bookings
            </Button>
            <Button variant="secondary" to="/admin/community">
              Community
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => loadOverview()}
              disabled={isLoading}
            >
              Refresh Overview
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
