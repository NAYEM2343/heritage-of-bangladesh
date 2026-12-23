import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { ArrowLeft, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import PageTransition from '../ui/PageTransition.jsx';
import PageMeta from '../common/PageMeta.jsx';
import EditorialProgressBar from '../motion/EditorialProgressBar.jsx';
import ThemeToggle from '../motion/ThemeToggle.jsx';
import { resolveRouteMeta } from '../../utils/routeMeta.js';
import './AdminLayout.css';

const ADMIN_NAV_LINKS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/heritage', label: 'Heritage' },
  { to: '/admin/destinations', label: 'Destinations' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/sellers', label: 'Sellers' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/guides', label: 'Guides' },
  { to: '/admin/community', label: 'Community' },
  { to: '/admin/users', label: 'Users' },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const routeMeta = resolveRouteMeta(location.pathname);
  const { isAuthenticated, logout } = useAuth();
  const prefersReducedMotion = useReducedMotion();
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
      <PageMeta {...routeMeta} noIndex isFallback />
      <EditorialProgressBar />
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

          <nav className="hb-admin-layout__actions" aria-label="Admin workspace navigation">
            {ADMIN_NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={Boolean(link.end)}
                className={({ isActive }) =>
                  `hb-admin-layout__nav-link${isActive ? ' is-active' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <m.span
                        layoutId={
                          prefersReducedMotion ? undefined : 'hb-admin-nav-pill'
                        }
                        className="hb-admin-layout__nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="hb-admin-layout__nav-label">{link.label}</span>
                  </>
                )}
              </NavLink>
            ))}

            <ThemeToggle variant="pill" className="hb-admin-layout__theme-btn" />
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
          </nav>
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
