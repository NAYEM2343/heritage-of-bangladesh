import { Link, useLocation, useOutlet } from 'react-router';
import { AnimatePresence } from 'motion/react';
import { ArrowLeft, Shield } from 'lucide-react';
import PageTransition from '../ui/PageTransition.jsx';
import './AdminLayout.css';

/**
 * Separate placeholder layout for /admin, isolated from the public MainLayout.
 * Does not implement authentication or real admin operations yet.
 */
export default function AdminLayout() {
  const location = useLocation();
  const outlet = useOutlet();

  return (
    <div className="hb-admin-layout">
      <a className="hb-skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="hb-admin-layout__header hb-surface-dark">
        <div className="hb-admin-layout__header-inner">
          <div className="hb-admin-layout__brand">
            <Shield size={18} aria-hidden="true" />
            <span className="hb-admin-layout__wordmark">
              HERITAGE ARCHIVE · ADMIN PREVIEW
            </span>
          </div>

          <Link to="/" className="hb-admin-layout__exit">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Public Site</span>
          </Link>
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
