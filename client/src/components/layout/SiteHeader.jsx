import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ChevronDown } from 'lucide-react';
import {
  NAVIGATION_LINKS,
  PRIMARY_NAVIGATION_LINKS,
  SECONDARY_NAVIGATION_LINKS,
} from '../../data/homepageData.js';
import { useAuth } from '../../hooks/useAuth.js';
import MobileNavDrawer from './MobileNavDrawer.jsx';
import './SiteHeader.css';

/**
 * Sticky editorial masthead with skip-to-content link, bilingual wordmark,
 * prioritized primary navigation (Home, Destinations, Archive, Discover),
 * secondary menu for Guides / Marketplace / Community, and accessible mobile drawer.
 */
export default function SiteHeader() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const moreMenuRef = useRef(null);
  const moreToggleRef = useRef(null);
  const location = useLocation();
  const { isLoading, isAuthenticated, hasRole } = useAuth();

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const isSecondaryActive = SECONDARY_NAVIGATION_LINKS.some((item) =>
    location.pathname.startsWith(item.to)
  );

  useEffect(() => {
    setIsMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMoreOpen) return undefined;

    function handlePointerDown(event) {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target)) {
        setIsMoreOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsMoreOpen(false);
        moreToggleRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMoreOpen]);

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
              {PRIMARY_NAVIGATION_LINKS.map((link) => (
                <li key={link.id}>
                  <NavLink
                    to={link.to}
                    end={Boolean(link.end)}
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

              <li className="hb-site-header__more" ref={moreMenuRef}>
                <button
                  ref={moreToggleRef}
                  type="button"
                  className={`hb-site-header__more-btn${
                    isSecondaryActive ? ' hb-site-header__link--active' : ''
                  }`}
                  aria-expanded={isMoreOpen}
                  aria-haspopup="true"
                  aria-controls="hb-header-more-menu"
                  onClick={() => setIsMoreOpen((prev) => !prev)}
                >
                  <span>More</span>
                  <ChevronDown
                    size={15}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className={`hb-site-header__chevron${
                      isMoreOpen ? ' hb-site-header__chevron--open' : ''
                    }`}
                  />
                </button>

                {isMoreOpen && (
                  <ul
                    id="hb-header-more-menu"
                    className="hb-site-header__dropdown"
                    aria-label="Additional platform sections"
                  >
                    {SECONDARY_NAVIGATION_LINKS.map((link) => (
                      <li key={link.id}>
                        <NavLink
                          to={link.to}
                          className={({ isActive }) =>
                            `hb-site-header__dropdown-link${
                              isActive
                                ? ' hb-site-header__dropdown-link--active'
                                : ''
                            }`
                          }
                          onClick={() => setIsMoreOpen(false)}
                        >
                          {link.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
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
