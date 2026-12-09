import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../hooks/useAuth.js';
import Button from '../ui/Button.jsx';
import '../ui/RoutePlaceholder.css';

export function isSafeInternalPath(candidate) {
  if (typeof candidate !== 'string') return false;
  if (!candidate.startsWith('/')) return false;
  if (candidate.startsWith('//') || candidate.startsWith('/\\')) return false;
  return true;
}

export function ProtectedRoute({ requiredRole, children }) {
  const { isLoading, isAuthenticated, hasRole, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    if (isLoading) return;

    if (isAuthenticated) {
      hasRedirectedRef.current = false;
      return;
    }

    if (hasRedirectedRef.current || location.pathname === '/login') {
      return;
    }

    hasRedirectedRef.current = true;
    const requestedPath = `${location.pathname}${location.search}${location.hash}`;
    const safeFrom = isSafeInternalPath(requestedPath) ? requestedPath : '/';
    navigate('/login', { replace: true, state: { from: safeFrom } });
  }, [
    isLoading,
    isAuthenticated,
    location.pathname,
    location.search,
    location.hash,
    navigate,
  ]);

  if (isLoading) {
    return (
      <section className="hb-route-shell" aria-busy="true" aria-live="polite">
        <div className="hb-route-shell__container">
          <div className="hb-route-shell__card">
            <p className="hb-eyebrow hb-route-shell__eyebrow">Session Check</p>
            <h1 className="hb-h2 hb-route-shell__title">Verifying Access</h1>
            <p className="hb-prose hb-route-shell__description">
              Checking your active session with the archive server…
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (requiredRole && !hasRole(requiredRole)) {
    return (
      <section className="hb-route-shell" aria-labelledby="access-denied-title">
        <div className="hb-route-shell__container">
          <div className="hb-route-shell__card">
            <p className="hb-eyebrow hb-route-shell__eyebrow">
              HTTP 403 · Restricted Access
            </p>
            <h1 id="access-denied-title" className="hb-h1 hb-route-shell__title">
              Access Denied
            </h1>
            <p className="hb-prose hb-route-shell__description">
              Signed in as <strong>{user?.email}</strong>, which does not hold
              the <code>{requiredRole}</code> role required for this section.
            </p>
            <div className="hb-route-shell__actions">
              <Button variant="brand" to="/profile">
                View Profile
              </Button>
              <Button variant="secondary" to="/">
                Return to Home
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return children || <Outlet />;
}

export default ProtectedRoute;
