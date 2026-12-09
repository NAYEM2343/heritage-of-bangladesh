import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import Button from '../components/ui/Button.jsx';
import { isSafeInternalPath } from '../components/common/ProtectedRoute.jsx';
import './AuthPages.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resolveReturnTarget(fromState) {
  let candidate = fromState;
  if (candidate && typeof candidate === 'object' && typeof candidate.pathname === 'string') {
    candidate = `${candidate.pathname}${candidate.search || ''}${candidate.hash || ''}`;
  }
  if (!isSafeInternalPath(candidate)) return '/profile';
  if (candidate.startsWith('/login') || candidate.startsWith('/register')) {
    return '/profile';
  }
  return candidate;
}

export default function LoginPage() {
  const { isLoading, isAuthenticated, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const initialEmail =
    typeof location.state?.registeredEmail === 'string'
      ? location.state.registeredEmail
      : '';
  const showRegisteredNotice = Boolean(location.state?.registrationSuccess);
  const returnTarget = resolveReturnTarget(location.state?.from);

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to={returnTarget} replace />;
  }

  function validateForm() {
    const errors = {};
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Please enter your password.';
    }
    return { errors, cleanEmail };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const { errors, cleanEmail } = validateForm();
    setFieldErrors(errors);
    setSubmitError('');

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: cleanEmail, password });
      navigate(returnTarget, { replace: true });
    } catch (error) {
      setSubmitError(
        error?.message || 'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="hb-auth-page" aria-labelledby="login-heading">
      <div className="hb-auth-page__container">
        <div className="hb-auth-card">
          <p className="hb-eyebrow hb-auth-card__eyebrow">
            Account Authentication
          </p>
          <h1 id="login-heading" className="hb-h1 hb-auth-card__title">
            Sign in to the Archive
          </h1>
          <p className="hb-prose hb-auth-card__subtitle">
            Access your traveler profile, visited districts, and session
            workspace via secure HttpOnly cookie authentication.
          </p>

          {showRegisteredNotice && (
            <div className="hb-auth-alert hb-auth-alert--success" role="status">
              Account created successfully. Please sign in with your email and
              password.
            </div>
          )}

          {submitError && (
            <div className="hb-auth-alert hb-auth-alert--error" role="alert">
              {submitError}
            </div>
          )}

          <form className="hb-auth-form" onSubmit={handleSubmit} noValidate>
            <div className="hb-auth-field">
              <label htmlFor="login-email" className="hb-auth-field__label">
                Email address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="hb-auth-field__input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? 'login-email-error' : undefined
                }
                disabled={isSubmitting || isLoading}
              />
              {fieldErrors.email && (
                <p id="login-email-error" className="hb-auth-field__error">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="hb-auth-field">
              <label htmlFor="login-password" className="hb-auth-field__label">
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="hb-auth-field__input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? 'login-password-error' : undefined
                }
                disabled={isSubmitting || isLoading}
              />
              {fieldErrors.password && (
                <p id="login-password-error" className="hb-auth-field__error">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="hb-auth-form__actions">
              <Button
                type="submit"
                variant="brand"
                className="hb-auth-form__submit"
                disabled={isSubmitting || isLoading}
              >
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </div>
          </form>

          <div className="hb-auth-card__footer">
            <span>New to Heritage of Bangladesh?</span>
            <Link
              to="/register"
              state={{ from: location.state?.from }}
              className="hb-auth-card__link"
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
