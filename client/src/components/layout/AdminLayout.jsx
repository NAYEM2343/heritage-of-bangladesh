import { useState } from 'react';
import { Link, useLocation, useNavigate, useOutlet } from 'react-router';
import { AnimatePresence } from 'motion/react';
import { ArrowLeft, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import PageTransition from '../ui/PageTransition.jsx';
import ScrollProgress from '../ui/ScrollProgress.jsx';
import SpotlightEffect from '../ui/SpotlightEffect.jsx';
import PageMeta from '../common/PageMeta.jsx';
import { resolveRouteMeta } from '../../utils/routeMeta.js';
import './AdminLayout.css';

/**
 * Isolated administrative layout for /admin, protected by ProtectedRoute (ADMIN).
 */
export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const routeMeta = resolveRouteMeta(location.pathname);
  const { isAuthenticated, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="hb-admin-layout">
      <ScrollProgress />
      <SpotlightEffect />
      <PageMeta {...routeMeta} noIndex isFallback />
      <a className="hb-skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="hb-admin-layout__header hb-surface-dark">
        <div className="hb-admin-layout__header-inner">
          <div className="hb-admin-layout__brand">
            <Shield size={18} aria-hidden="true" />
            <span className="hb-admin-layout__wordmark">
              HERITAGE ARCHIVE · ADMIN WORKSPACE
            </span>
          </div>

          <div className="hb-admin-layout__actions">
            <Link to="/admin" className="hb-admin-layout__exit">
              <span>Overview</span>
            </Link>
            <Link to="/admin/sellers" className="hb-admin-layout__exit">
              <span>Seller Review</span>
            </Link>
            <Link to="/admin/orders" className="hb-admin-layout__exit">
              <span>Orders</span>
            </Link>
            <Link to="/admin/guides" className="hb-admin-layout__exit">
              <span>Guide Review</span>
            </Link>
            <Link to="/admin/community" className="hb-admin-layout__exit">
              <span>Community</span>
            </Link>
            {isAuthenticated && (
              <button
                type="button"
                className="hb-admin-layout__logout"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                <LogOut size={16} aria-hidden="true" />
                <span>{isLoggingOut ? 'Signing out…' : 'Sign out'}</span>
              </button>
            )}
            <Link to="/" className="hb-admin-layout__exit">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Public Site</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="hb-admin-layout__main" tabIndex={-1}>
        <AnimatePresence mode="wait" initial={false}>
          <PageTransition key={location.pathname}>{outlet}</PageTransition>
        </AnimatePresence>
      </main>
    </div>
  );
}
