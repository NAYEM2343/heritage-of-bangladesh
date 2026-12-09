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

export default function RegisterPage() {
  const { isLoading, isAuthenticated, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const returnTarget = resolveReturnTarget(location.state?.from);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to={returnTarget} replace />;
  }

  function validateForm() {
    const errors = {};
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      errors.fullName = 'Full name is required.';
    } else if (cleanName.length > 120) {
      errors.fullName = 'Full name must not exceed 120 characters.';
    }

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 160) {
      errors.email = 'Please provide a valid email address.';
    }

    if (cleanPhone && cleanPhone.length > 25) {
      errors.phone = 'Phone number must not exceed 25 characters.';
    }

    if (!password || password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    return { errors, cleanName, cleanEmail, cleanPhone };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const { errors, cleanName, cleanEmail, cleanPhone } = validateForm();
    setFieldErrors(errors);
    setSubmitError('');

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        full_name: cleanName,
        email: cleanEmail,
        phone: cleanPhone || undefined,
        password,
      });

      navigate('/login', {
        replace: true,
        state: {
          from: location.state?.from,
          registeredEmail: cleanEmail,
          registrationSuccess: true,
        },
      });
    } catch (error) {
      setSubmitError(
        error?.message || 'Registration failed. Please check your details.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="hb-auth-page" aria-labelledby="register-heading">
      <div className="hb-auth-page__container">
        <div className="hb-auth-card">
          <p className="hb-eyebrow hb-auth-card__eyebrow">
            Account Registration
          </p>
          <h1 id="register-heading" className="hb-h1 hb-auth-card__title">
            Create an Archive Account
          </h1>
          <p className="hb-prose hb-auth-card__subtitle">
            Register as a Heritage of Bangladesh member to track your profile
            and travel journey across all 64 districts.
          </p>

          {submitError && (
            <div className="hb-auth-alert hb-auth-alert--error" role="alert">
              {submitError}
            </div>
          )}

          <form className="hb-auth-form" onSubmit={handleSubmit} noValidate>
            <div className="hb-auth-field">
              <label htmlFor="register-name" className="hb-auth-field__label">
                Full name
              </label>
              <input
                id="register-name"
                name="full_name"
                type="text"
                autoComplete="name"
                required
                className="hb-auth-field__input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={
                  fieldErrors.fullName ? 'register-name-error' : undefined
                }
                disabled={isSubmitting || isLoading}
              />
              {fieldErrors.fullName && (
                <p id="register-name-error" className="hb-auth-field__error">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            <div className="hb-auth-field">
              <label htmlFor="register-email" className="hb-auth-field__label">
                Email address
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="hb-auth-field__input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? 'register-email-error' : undefined
                }
                disabled={isSubmitting || isLoading}
              />
              {fieldErrors.email && (
                <p id="register-email-error" className="hb-auth-field__error">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="hb-auth-field">
              <label htmlFor="register-phone" className="hb-auth-field__label">
                Phone number{' '}
                <span className="hb-auth-field__optional">(optional)</span>
              </label>
              <input
                id="register-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                className="hb-auth-field__input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={
                  fieldErrors.phone ? 'register-phone-error' : undefined
                }
                disabled={isSubmitting || isLoading}
              />
              {fieldErrors.phone && (
                <p id="register-phone-error" className="hb-auth-field__error">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            <div className="hb-auth-field">
              <label
                htmlFor="register-password"
                className="hb-auth-field__label"
              >
                Password
              </label>
              <input
                id="register-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                className="hb-auth-field__input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? 'register-password-error' : undefined
                }
                disabled={isSubmitting || isLoading}
              />
              {fieldErrors.password && (
                <p id="register-password-error" className="hb-auth-field__error">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="hb-auth-field">
              <label
                htmlFor="register-confirm-password"
                className="hb-auth-field__label"
              >
                Confirm password
              </label>
              <input
                id="register-confirm-password"
                name="confirm_password"
                type="password"
                autoComplete="new-password"
                required
                className="hb-auth-field__input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword
                    ? 'register-confirm-password-error'
                    : undefined
                }
                disabled={isSubmitting || isLoading}
              />
              {fieldErrors.confirmPassword && (
                <p
                  id="register-confirm-password-error"
                  className="hb-auth-field__error"
                >
                  {fieldErrors.confirmPassword}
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
                {isSubmitting ? 'Creating account…' : 'Create account'}
              </Button>
            </div>
          </form>

          <div className="hb-auth-card__footer">
            <span>Already have an account?</span>
            <Link
              to="/login"
              state={{ from: location.state?.from }}
              className="hb-auth-card__link"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
