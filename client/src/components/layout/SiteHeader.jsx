import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { NAVIGATION_LINKS } from '../../data/homepageData.js';
import { useAuth } from '../../hooks/useAuth.js';
import MobileNavDrawer from './MobileNavDrawer.jsx';
import './SiteHeader.css';

/**
 * Sticky editorial masthead with skip-to-content link, bilingual wordmark,
 * dedicated React Router primary navigation, and accessible mobile drawer.
 */
export default function SiteHeader() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const { isLoading, isAuthenticated, hasRole } = useAuth();

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <a className="hb-skip-link" href="#main-content">
        Skip to main content
      </a>

      <header
        className={`hb-site-header${isScrolled ? ' hb-site-header--scrolled' : ''}`}
      >
        <div className="hb-site-header__inner">
          <Link to="/" className="hb-site-header__brand">
            <span className="hb-site-header__wordmark">
              HERITAGE OF BANGLADESH
            </span>
            <span className="hb-site-header__rule" aria-hidden="true" />
            <span className="hb-site-header__bn hb-bn-display" lang="bn">
              বাংলাদেশের ঐতিহ্য
            </span>
          </Link>

          <nav
            className="hb-site-header__nav"
            aria-label="Primary navigation"
          >
            <ul className="hb-site-header__links">
              {NAVIGATION_LINKS.map((link) => (
                <li key={link.id}>
                  <NavLink
                    to={link.to}
                    className={({ isActive }) =>
                      `hb-site-header__link${
                        isActive ? ' hb-site-header__link--active' : ''
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="hb-site-header__actions">
            <Link
              to="/discover"
              className="hb-site-header__status-btn"
              title="Discover Bangladesh across 8 divisions"
            >
              <span>8 Divisions</span>
              <span className="hb-site-header__status-pill hb-mono">
                Atlas
              </span>
            </Link>

            {!isLoading &&
              (isAuthenticated ? (
                <>
                  {hasRole('ADMIN') && (
                    <Link to="/admin" className="hb-site-header__auth-link">
                      Admin
                    </Link>
                  )}
                  <Link to="/profile" className="hb-site-header__auth-link">
                    Profile
                  </Link>
                </>
              ) : (
                <Link to="/login" className="hb-site-header__auth-link">
                  Sign in
                </Link>
              ))}

            <button
              ref={menuButtonRef}
              type="button"
              className="hb-site-header__menu-btn"
              aria-expanded={isDrawerOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setIsDrawerOpen((prev) => !prev)}
            >
              {isDrawerOpen ? 'CLOSE' : 'MENU'}
            </button>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
        links={NAVIGATION_LINKS}
        returnFocusRef={menuButtonRef}
      />
    </>
  );
}
