import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { ChevronDown, Search } from 'lucide-react';
import {
  NAVIGATION_LINKS,
  PRIMARY_NAVIGATION_LINKS,
  SECONDARY_NAVIGATION_LINKS,
} from '../../data/homepageData.js';
import { useAuth } from '../../hooks/useAuth.js';
import MobileNavDrawer from './MobileNavDrawer.jsx';
import CommandQuickJump from '../motion/CommandQuickJump.jsx';
import ThemeToggle from '../motion/ThemeToggle.jsx';
import './SiteHeader.css';

export default function SiteHeader() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const menuButtonRef = useRef(null);
  const moreMenuRef = useRef(null);
  const moreToggleRef = useRef(null);
  const searchTriggerRef = useRef(null);
  const location = useLocation();
  const { isLoading, isAuthenticated, hasRole } = useAuth();

  const isApplePlatform =
    typeof navigator !== 'undefined' &&
    /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
  const shortcutLabel = isApplePlatform ? '⌘K' : 'Ctrl K';

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const handleCloseCommand = useCallback(() => {
    setIsCommandOpen(false);
  }, []);

  useEffect(() => {
    function handleCommandShortcut(event) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') {
        return;
      }

      if (isCommandOpen) {
        event.preventDefault();
        setIsCommandOpen(false);
        return;
      }

      const target = event.target;
      const isEditable =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          Boolean(
            target.closest('input, textarea, select, [contenteditable="true"]')
          ));
      if (isEditable) {
        return;
      }

      event.preventDefault();
      setIsMoreOpen(false);
      setIsDrawerOpen(false);
      setIsCommandOpen(true);
    }

    document.addEventListener('keydown', handleCommandShortcut);
    return () => document.removeEventListener('keydown', handleCommandShortcut);
  }, [isCommandOpen]);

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
                    {({ isActive }) => (
                      <>
                        <span>{link.label}</span>
                        {isActive && (
                          <m.span
                            layoutId={
                              prefersReducedMotion ? undefined : 'hb-header-nav-underline'
                            }
                            className="hb-site-header__underline"
                            transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                            aria-hidden="true"
                          />
                        )}
                      </>
                    )}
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
                  {isSecondaryActive && (
                    <m.span
                      layoutId={
                        prefersReducedMotion ? undefined : 'hb-header-nav-underline'
                      }
                      className="hb-site-header__underline"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      aria-hidden="true"
                    />
                  )}
                </button>

                <AnimatePresence>
                  {isMoreOpen && (
                    <m.ul
                      id="hb-header-more-menu"
                      className="hb-site-header__dropdown"
                      aria-label="Additional platform sections"
                      initial={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }
                      }
                      animate={
                        prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
                      }
                      exit={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }
                      }
                      transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: [0.22, 1, 0.36, 1] }}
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
                    </m.ul>
                  )}
                </AnimatePresence>
              </li>
            </ul>
          </nav>

          <div className="hb-site-header__actions">
            <button
              ref={searchTriggerRef}
              type="button"
              className="hb-site-header__search-trigger"
              aria-label={`Search archive (${shortcutLabel})`}
              aria-haspopup="dialog"
              aria-expanded={isCommandOpen}
              onClick={() => setIsCommandOpen(true)}
            >
              <Search size={15} strokeWidth={1.75} aria-hidden="true" />
              <span className="hb-site-header__search-label">Search</span>
              <kbd className="hb-site-header__search-kbd">{shortcutLabel}</kbd>
            </button>

            <ThemeToggle className="hb-site-header__theme-btn" />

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

      <CommandQuickJump
        isOpen={isCommandOpen}
        onClose={handleCloseCommand}
        returnFocusRef={searchTriggerRef}
      />
    </>
  );
}
