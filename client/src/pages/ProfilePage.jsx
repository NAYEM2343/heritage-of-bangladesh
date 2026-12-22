import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import Button from '../components/ui/Button.jsx';
import './ProfilePage.css';

function formatMemberSince(isoDate) {
  if (!isoDate) return 'Unavailable';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Unavailable';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function ProfilePage() {
  const { user, hasRole, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionError, setActionError] = useState('');

  async function handleLogout() {
    if (isLoggingOut) return;
    setActionError('');
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      setActionError(error?.message || 'Unable to log out cleanly.');
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleRefresh() {
    if (isRefreshing) return;
    setActionError('');
    setIsRefreshing(true);
    try {
      await refreshUser();
    } catch (error) {
      setActionError(error?.message || 'Unable to refresh profile.');
    } finally {
      setIsRefreshing(false);
    }
  }

  const homeLocation = user?.home_district_name
    ? user.home_division_name
      ? `${user.home_district_name}, ${user.home_division_name}`
      : user.home_district_name
    : 'Not set';

  return (
    <section className="hb-profile-page" aria-labelledby="profile-heading">
      <div className="hb-profile-page__container">
        <div className="hb-profile-card">
          <div className="hb-profile-card__header">
            <div>
              <p className="hb-eyebrow hb-profile-card__eyebrow">
                Authenticated Member Profile
              </p>
              <h1 id="profile-heading" className="hb-h1 hb-profile-card__title">
                {user?.full_name || 'Archive Member'}
              </h1>
              <p className="hb-prose hb-profile-card__email">{user?.email}</p>
            </div>

            <div className="hb-profile-card__roles" aria-label="Assigned roles">
              {(user?.roles?.length ? user.roles : ['REGISTERED_USER']).map(
                (roleCode) => (
                  <span key={roleCode} className="hb-profile-role-badge">
                    {roleCode}
                  </span>
                )
              )}
            </div>
          </div>

          {actionError && (
            <div className="hb-profile-alert" role="alert">
              {actionError}
            </div>
          )}

          <div className="hb-profile-grid">
            <div className="hb-profile-item">
              <span className="hb-mono hb-profile-item__label">
                Account Status
              </span>
              <p className="hb-profile-item__value">
                {user?.account_status || 'ACTIVE'}
              </p>
            </div>

            <div className="hb-profile-item">
              <span className="hb-mono hb-profile-item__label">Phone</span>
              <p className="hb-profile-item__value">
                {user?.phone || 'Not provided'}
              </p>
            </div>

            <div className="hb-profile-item">
              <span className="hb-mono hb-profile-item__label">
                Home District
              </span>
              <p className="hb-profile-item__value">{homeLocation}</p>
            </div>

            <div className="hb-profile-item">
              <span className="hb-mono hb-profile-item__label">
                Visited Districts · Member Since
              </span>
              <p className="hb-profile-item__value">
                {user?.visited_districts_count ?? 0} districts ·{' '}
                {formatMemberSince(user?.created_at)}
              </p>
            </div>
          </div>

          <div className="hb-profile-bio">
            <span className="hb-mono hb-profile-item__label">Bio</span>
            <p className="hb-prose hb-profile-bio__text">
              {user?.bio || 'No traveler bio added yet.'}
            </p>
          </div>

          <div className="hb-profile-actions">
            <Button
              type="button"
              variant="brand"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? 'Signing out…' : 'Sign out'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleRefresh}
              disabled={isRefreshing || isLoggingOut}
            >
              {isRefreshing ? 'Refreshing…' : 'Refresh Profile'}
            </Button>
            <Button variant="secondary" to="/cart">
              Shopping Cart
            </Button>
            <Button variant="secondary" to="/orders">
              My Orders
            </Button>
            <Button variant="secondary" to="/community">
              Community Discussions
            </Button>
            {user?.id && (
              <Button variant="secondary" to={`/community/members/${user.id}`}>
                Public Member Profile
              </Button>
            )}
            {hasRole('GUIDE') ? (
              <Button variant="secondary" to="/guides/me">
                Manage Guide Profile
              </Button>
            ) : (
              <Button variant="secondary" to="/guides/apply">
                Guide Application
              </Button>
            )}
            {hasRole('SELLER') ? (
              <Button variant="secondary" to="/marketplace/seller">
                Open Seller Dashboard
              </Button>
            ) : (
              <Button variant="secondary" to="/marketplace/sell">
                Become a Seller
              </Button>
            )}
            {hasRole('ADMIN') && (
              <Button variant="primary" to="/admin">
                Open Admin Workspace
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
