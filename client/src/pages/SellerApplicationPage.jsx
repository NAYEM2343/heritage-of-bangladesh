import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  fetchDistrictOptions,
  fetchMySellerApplication,
  submitSellerApplication,
} from '../services/sellerService.js';
import './SellerApplicationPage.css';

function formatDateTime(value) {
  if (!value) return 'Not available';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Not available';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusMessage(application) {
  if (application.status === 'APPROVED') {
    return 'Your seller account has been verified and approved. The SELLER role is active for your account.';
  }
  if (application.status === 'REJECTED') {
    return 'Your seller verification application was rejected by an administrator. The SELLER role has not been granted.';
  }
  return 'Your seller application is pending administrator review. The SELLER role is granted only after approval.';
}

export default function SellerApplicationPage() {
  const { user, refreshUser } = useAuth();

  const [application, setApplication] = useState(null);
  const [districts, setDistricts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  const [shopName, setShopName] = useState('');
  const [originDistrictId, setOriginDistrictId] = useState('');
  const [businessRegRef, setBusinessRegRef] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback((signal) => {
    setStatus('loading');
    setLoadError('');

    Promise.all([
      fetchMySellerApplication({ signal }),
      fetchDistrictOptions({ signal }),
    ])
      .then(([existingApp, districtList]) => {
        if (signal?.aborted) return;
        setApplication(existingApp);
        setDistricts(districtList);
        setStatus('ready');
      })
      .catch((error) => {
        if (signal?.aborted || error?.name === 'AbortError') return;
        setLoadError(
          error?.message || 'Unable to load seller application status.'
        );
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData, reloadCount]);

  function validateForm() {
    const errors = {};
    const cleanShop = shopName.trim();
    const cleanReg = businessRegRef.trim();
    const cleanDesc = description.trim();
    const cleanNotes = notes.trim();

    if (cleanShop.length < 3 || cleanShop.length > 150) {
      errors.shopName = 'Shop name must be between 3 and 150 characters.';
    }
    if (!originDistrictId) {
      errors.originDistrictId = 'Please select your shop origin district.';
    }
    if (cleanReg.length < 3 || cleanReg.length > 255) {
      errors.businessRegRef =
        'Business registration reference must be between 3 and 255 characters.';
    }
    if (cleanDesc.length > 2000) {
      errors.description = 'Shop description must not exceed 2000 characters.';
    }
    if (cleanNotes.length > 1000) {
      errors.notes = 'Supporting notes must not exceed 1000 characters.';
    }

    return { errors, cleanShop, cleanReg, cleanDesc, cleanNotes };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const { errors, cleanShop, cleanReg, cleanDesc, cleanNotes } = validateForm();
    setFieldErrors(errors);
    setSubmitError('');
    setSubmitSuccess('');

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await submitSellerApplication({
        shop_name: cleanShop,
        origin_district_id: originDistrictId,
        description: cleanDesc,
        business_registration_ref: cleanReg,
        notes: cleanNotes,
      });
      setApplication(created);
      setSubmitSuccess(
        'Application submitted successfully and marked as PENDING verification.'
      );
      await refreshUser().catch(() => null);
    } catch (error) {
      setSubmitError(
        error?.message || 'Unable to submit seller application.'
      );
      if (error?.status === 409) {
        setReloadCount((c) => c + 1);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const badgeModifier =
    application?.status === 'APPROVED'
      ? 'approved'
      : application?.status === 'REJECTED'
      ? 'rejected'
      : 'pending';

  return (
    <section
      className="hb-seller-apply"
      aria-labelledby="seller-apply-heading"
    >
      <div className="hb-seller-apply__container">
        <nav className="hb-seller-apply__nav" aria-label="Breadcrumb">
          <Link className="hb-seller-apply__back" to="/marketplace">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Marketplace</span>
          </Link>
        </nav>

        <div className="hb-seller-apply__card">
          {status === 'loading' && (
            <div role="status" aria-live="polite">
              <p className="hb-eyebrow hb-seller-apply__eyebrow">
                Seller Registration
              </p>
              <h1 id="seller-apply-heading" className="hb-h2 hb-seller-apply__title">
                Checking Application Status
              </h1>
              <p className="hb-prose hb-seller-apply__subtitle">
                Loading your marketplace seller verification record…
              </p>
            </div>
          )}

          {status === 'error' && (
            <div role="alert">
              <p className="hb-eyebrow hb-seller-apply__eyebrow">
                Seller Registration · Error
              </p>
              <h1 id="seller-apply-heading" className="hb-h2 hb-seller-apply__title">
                Unable to load seller status
              </h1>
              <p className="hb-prose hb-seller-apply__subtitle">{loadError}</p>
              <Button
                type="button"
                variant="brand"
                onClick={() => setReloadCount((c) => c + 1)}
              >
                Retry
              </Button>
            </div>
          )}

          {status === 'ready' && application && (
            <div>
              <div className="hb-seller-apply__status-header">
                <div>
                  <p className="hb-eyebrow hb-seller-apply__eyebrow">
                    Seller Application Status
                  </p>
                  <h1
                    id="seller-apply-heading"
                    className="hb-h1 hb-seller-apply__title"
                  >
                    {application.shop_name}
                  </h1>
                </div>
                <span
                  className={`hb-seller-status-badge hb-seller-status-badge--${badgeModifier}`}
                >
                  {application.status}
                </span>
              </div>

              {submitSuccess && (
                <div
                  className="hb-seller-apply__alert hb-seller-apply__alert--success"
                  role="status"
                >
                  {submitSuccess}
                </div>
              )}

              <p className="hb-prose hb-seller-apply__subtitle">
                {getStatusMessage(application)}
              </p>

              <div className="hb-seller-apply__meta">
                <div className="hb-seller-apply__meta-item">
                  <span className="hb-mono hb-seller-apply__meta-label">
                    Origin District
                  </span>
                  <p className="hb-seller-apply__meta-value">
                    {[
                      application.origin_district_name,
                      application.origin_division_name,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>

                <div className="hb-seller-apply__meta-item">
                  <span className="hb-mono hb-seller-apply__meta-label">
                    Business Registration Ref
                  </span>
                  <p className="hb-seller-apply__meta-value">
                    {application.business_registration_ref}
                  </p>
                </div>

                <div className="hb-seller-apply__meta-item">
                  <span className="hb-mono hb-seller-apply__meta-label">
                    Submitted
                  </span>
                  <p className="hb-seller-apply__meta-value">
                    {formatDateTime(application.submitted_at)}
                  </p>
                </div>

                <div className="hb-seller-apply__meta-item">
                  <span className="hb-mono hb-seller-apply__meta-label">
                    Verification Outcome
                  </span>
                  <p className="hb-seller-apply__meta-value">
                    {application.reviewed_at
                      ? `${application.status} on ${formatDateTime(
                          application.reviewed_at
                        )}`
                      : 'Awaiting administrator review'}
                  </p>
                </div>

                {application.description && (
                  <div className="hb-seller-apply__meta-item">
                    <span className="hb-mono hb-seller-apply__meta-label">
                      Shop Description
                    </span>
                    <p className="hb-seller-apply__meta-value">
                      {application.description}
                    </p>
                  </div>
                )}

                {application.notes && (
                  <div className="hb-seller-apply__meta-item">
                    <span className="hb-mono hb-seller-apply__meta-label">
                      Verification Notes
                    </span>
                    <p className="hb-seller-apply__meta-value">
                      {application.notes}
                    </p>
                  </div>
                )}
              </div>

              <div className="hb-seller-apply__actions">
                {application.status === 'APPROVED' && (
                  <Button variant="brand" to="/marketplace/seller">
                    Open Seller Dashboard
                  </Button>
                )}
                <Button variant="secondary" to="/marketplace">
                  Browse Marketplace
                </Button>
                <Button variant="primary" to="/profile">
                  View Account Profile
                </Button>
              </div>
            </div>
          )}

          {status === 'ready' && !application && (
            <div>
              <p className="hb-eyebrow hb-seller-apply__eyebrow">
                Marketplace Verification
              </p>
              <h1
                id="seller-apply-heading"
                className="hb-h1 hb-seller-apply__title"
              >
                Apply to Become a Seller
              </h1>
              <p className="hb-prose hb-seller-apply__subtitle">
                Applying as <strong>{user?.full_name}</strong> ({user?.email}).
                Applications remain <code>PENDING</code> until verified by an
                administrator.
              </p>

              {submitError && (
                <div
                  className="hb-seller-apply__alert hb-seller-apply__alert--error"
                  role="alert"
                >
                  {submitError}
                </div>
              )}

              <form
                className="hb-seller-apply__form"
                onSubmit={handleSubmit}
                noValidate
              >
                <div className="hb-seller-apply__field">
                  <label
                    htmlFor="seller-shop-name"
                    className="hb-seller-apply__label"
                  >
                    Shop name
                  </label>
                  <input
                    id="seller-shop-name"
                    name="shop_name"
                    type="text"
                    required
                    maxLength={150}
                    className="hb-seller-apply__input"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.shopName)}
                    aria-describedby={
                      fieldErrors.shopName ? 'seller-shop-error' : undefined
                    }
                    disabled={isSubmitting}
                  />
                  {fieldErrors.shopName && (
                    <p id="seller-shop-error" className="hb-seller-apply__error">
                      {fieldErrors.shopName}
                    </p>
                  )}
                </div>

                <div className="hb-seller-apply__field">
                  <label
                    htmlFor="seller-origin-district"
                    className="hb-seller-apply__label"
                  >
                    Origin district
                  </label>
                  <select
                    id="seller-origin-district"
                    name="origin_district_id"
                    required
                    className="hb-seller-apply__select"
                    value={originDistrictId}
                    onChange={(e) => setOriginDistrictId(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.originDistrictId)}
                    aria-describedby={
                      fieldErrors.originDistrictId
                        ? 'seller-district-error'
                        : undefined
                    }
                    disabled={isSubmitting || districts.length === 0}
                  >
                    <option value="">
                      {districts.length === 0
                        ? 'No districts available'
                        : 'Select origin district'}
                    </option>
                    {districts.map((dist) => (
                      <option key={dist.id} value={String(dist.id)}>
                        {dist.divisionName
                          ? `${dist.name} (${dist.divisionName})`
                          : dist.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.originDistrictId && (
                    <p
                      id="seller-district-error"
                      className="hb-seller-apply__error"
                    >
                      {fieldErrors.originDistrictId}
                    </p>
                  )}
                </div>

                <div className="hb-seller-apply__field">
                  <label
                    htmlFor="seller-reg-ref"
                    className="hb-seller-apply__label"
                  >
                    Business / artisan registration reference
                  </label>
                  <input
                    id="seller-reg-ref"
                    name="business_registration_ref"
                    type="text"
                    required
                    maxLength={255}
                    placeholder="e.g. Trade License or Artisan Guild ID"
                    className="hb-seller-apply__input"
                    value={businessRegRef}
                    onChange={(e) => setBusinessRegRef(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.businessRegRef)}
                    aria-describedby={
                      fieldErrors.businessRegRef
                        ? 'seller-reg-error'
                        : undefined
                    }
                    disabled={isSubmitting}
                  />
                  {fieldErrors.businessRegRef && (
                    <p id="seller-reg-error" className="hb-seller-apply__error">
                      {fieldErrors.businessRegRef}
                    </p>
                  )}
                </div>

                <div className="hb-seller-apply__field">
                  <label
                    htmlFor="seller-description"
                    className="hb-seller-apply__label"
                  >
                    Shop description{' '}
                    <span className="hb-seller-apply__optional">(optional)</span>
                  </label>
                  <textarea
                    id="seller-description"
                    name="description"
                    maxLength={2000}
                    className="hb-seller-apply__textarea"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.description)}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.description && (
                    <p className="hb-seller-apply__error">
                      {fieldErrors.description}
                    </p>
                  )}
                </div>

                <div className="hb-seller-apply__field">
                  <label
                    htmlFor="seller-notes"
                    className="hb-seller-apply__label"
                  >
                    Supporting verification notes{' '}
                    <span className="hb-seller-apply__optional">(optional)</span>
                  </label>
                  <textarea
                    id="seller-notes"
                    name="notes"
                    maxLength={1000}
                    className="hb-seller-apply__textarea"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.notes)}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.notes && (
                    <p className="hb-seller-apply__error">{fieldErrors.notes}</p>
                  )}
                </div>

                <div className="hb-seller-apply__actions">
                  <Button
                    type="submit"
                    variant="brand"
                    disabled={isSubmitting || districts.length === 0}
                  >
                    {isSubmitting
                      ? 'Submitting application…'
                      : 'Submit Seller Application'}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
