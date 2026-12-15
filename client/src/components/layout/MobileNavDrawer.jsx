import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../../hooks/useAuth.js';
import './MobileNavDrawer.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const DRAWER_EASE = [0.22, 1, 0.36, 1];

/**
 * Full-screen Sundarbans Deep (#14332A) navigation drawer for viewports < 1024px.
 * Implements focus trapping, Escape-to-close, body scroll locking, and focus restoration.
 */
export default function MobileNavDrawer({
  isOpen,
  onClose,
  links,
  returnFocusRef,
}) {
  const drawerRef = useRef(null);
  const closeButtonRef = useRef(null);
  const wasOpenRef = useRef(false);
  const shouldReduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const { isLoading, isAuthenticated, hasRole, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleMobileLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      onClose();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const frameId = requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });

      const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
          return;
        }

        if (event.key === 'Tab' && drawerRef.current) {
          const focusables = Array.from(
            drawerRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
          );
          if (focusables.length === 0) return;

          const first = focusables[0];
          const last = focusables[focusables.length - 1];

          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      };

      document.addEventListener('keydown', handleKeyDown);

      return () => {
        cancelAnimationFrame(frameId);
        document.body.style.overflow = previousOverflow;
        document.removeEventListener('keydown', handleKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef?.current?.focus();
    }

    return undefined;
  }, [isOpen, onClose, returnFocusRef]);

  const backdropTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { duration: 0.22, ease: DRAWER_EASE };

  const drawerTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { duration: 0.28, ease: DRAWER_EASE };

  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="hb-mobile-drawer-overlay">
          <motion.div
            className="hb-mobile-drawer__backdrop"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={backdropTransition}
            onClick={onClose}
          />
          <motion.div
            id="mobile-nav-drawer"
            ref={drawerRef}
            className="hb-mobile-drawer hb-surface-dark"
            role="dialog"
            aria-modal="true"
            aria-label="Primary site navigation"
            initial={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
            animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
            transition={drawerTransition}
          >
      <div className="hb-mobile-drawer__top">
        <Link to="/" className="hb-mobile-drawer__brand" onClick={onClose}>
          <span className="hb-mobile-drawer__title">HERITAGE OF BANGLADESH</span>
          <span className="hb-mobile-drawer__bn hb-bn-display" lang="bn">
            বাংলাদেশের ঐতিহ্য
          </span>
        </Link>

        <button
          ref={closeButtonRef}
          type="button"
          className="hb-mobile-drawer__close"
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          CLOSE
        </button>
      </div>

      <nav className="hb-mobile-drawer__nav" aria-label="Mobile navigation">
        <ul className="hb-mobile-drawer__list">
          {links.map((link, index) => (
            <li className="hb-mobile-drawer__item" key={link.id}>
              <NavLink
                to={link.to}
                end={Boolean(link.end)}
                className={({ isActive }) =>
                  `hb-mobile-drawer__link${
                    isActive ? ' hb-mobile-drawer__link--active' : ''
                  }`
                }
                onClick={onClose}
              >
                <span className="hb-mono hb-mobile-drawer__index">
                  0{index + 1}
                </span>
                <span className="hb-mobile-drawer__label">{link.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="hb-mobile-drawer__footer">
        {!isLoading && (
          <div className="hb-mobile-drawer__auth">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="hb-mobile-drawer__auth-btn"
                  onClick={onClose}
                >
                  Profile
                </Link>
                {hasRole('ADMIN') && (
                  <Link
                    to="/admin"
                    className="hb-mobile-drawer__auth-btn"
                    onClick={onClose}
                  >
                    Admin
                  </Link>
                )}
                <button
                  type="button"
                  className="hb-mobile-drawer__auth-btn"
                  onClick={handleMobileLogout}
                  disabled={isLoggingOut}
                >
                  {isLoggingOut ? 'Signing out…' : 'Sign out'}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hb-mobile-drawer__auth-btn"
                  onClick={onClose}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="hb-mobile-drawer__auth-btn"
                  onClick={onClose}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        )}
        <span className="hb-mono hb-mobile-drawer__note">
          8 DIVISIONS · 64 DISTRICTS · HERITAGE ARCHIVE
        </span>
      </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
