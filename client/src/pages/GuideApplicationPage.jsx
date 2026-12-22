import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  fetchMyGuideApplication,
  submitGuideApplication,
} from '../services/guideService.js';
import { fetchDistrictOptions } from '../services/sellerService.js';
import { formatProductPrice } from '../services/productService.js';
import './GuideApplicationPage.css';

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

function getStatusDescription(application) {
  if (application.status === 'APPROVED') {
    return 'Your guide application has been verified and approved. The GUIDE role is active for your account.';
  }
  if (application.status === 'REJECTED') {
    return 'Your guide application was rejected during administrator review. The GUIDE role has not been granted.';
  }
  return 'Your guide application is pending administrator review. Your profile will appear in the public directory only after verification and approval.';
}

export default function GuideApplicationPage() {
  const { user, refreshUser, hasRole } = useAuth();

  const [application, setApplication] = useState(null);
  const [districts, setDistricts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');

  const [primaryDistrictId, setPrimaryDistrictId] = useState('');
  const [bio, setBio] = useState('');
  const [languages, setLanguages] = useState('Bangla, English');
  const [experienceYears, setExperienceYears] = useState('1');
  const [dailyRate, setDailyRate] = useState('');
  const [documentReference, setDocumentReference] = useState('');
  const [notes, setNotes] = useState('');
  const [expertiseList, setExpertiseList] = useState([]);

  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadInitial = useCallback(async (signal) => {
    setStatus('loading');
    setLoadError('');
    try {
      const [appData, distData] = await Promise.all([
        fetchMyGuideApplication({ signal }),
        fetchDistrictOptions({ signal }),
      ]);
      setApplication(appData);
      setDistricts(distData);
      setStatus('ready');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setLoadError(err?.message || 'Unable to load guide application status.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadInitial(controller.signal);
    return () => controller.abort();
  }, [loadInitial]);

  function handleAddExpertise() {
    if (expertiseList.length >= 10) return;
    setExpertiseList((prev) => [...prev, { specialty: '', district_id: '' }]);
  }

  function handleExpertiseChange(index, field, value) {
    setExpertiseList((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  function handleRemoveExpertise(index) {
    setExpertiseList((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    setSubmitError('');
    setSubmitSuccess('');

    if (!primaryDistrictId) {
      setSubmitError('Please select your primary operating district.');
      return;
    }
    const cleanBio = bio.trim();
    if (cleanBio.length < 20) {
      setSubmitError('Please write a bio of at least 20 characters.');
      return;
    }
    const cleanLang = languages.trim();
    if (cleanLang.length < 2) {
      setSubmitError('Please list at least one spoken language.');
      return;
    }
    const expNum = Number.parseInt(experienceYears, 10);
    if (!Number.isInteger(expNum) || expNum < 0 || expNum > 80) {
      setSubmitError('Experience years must be a whole number between 0 and 80.');
      return;
    }
    const rateNum = Number(dailyRate);
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      setSubmitError('Daily rate must be a positive amount in BDT.');
      return;
    }
    const cleanDoc = documentReference.trim();
    if (cleanDoc.length < 3) {
      setSubmitError(
        'Please provide a credential or verification document reference (at least 3 characters).'
      );
      return;
    }

    const cleanedExpertise = expertiseList
      .map((item) => ({
        specialty: item.specialty.trim(),
        ...(item.district_id ? { district_id: Number(item.district_id) } : {}),
      }))
      .filter((item) => item.specialty.length >= 2);

    setIsSubmitting(true);
    try {
      const created = await submitGuideApplication({
        primary_district_id: Number(primaryDistrictId),
        bio: cleanBio,
        languages: cleanLang,
        experience_years: expNum,
        daily_rate: rateNum,
        document_reference: cleanDoc,
        notes: notes.trim() || undefined,
        expertise: cleanedExpertise,
      });
      setApplication(created);
      setSubmitSuccess(
        'Your guide application has been submitted and is pending administrator verification.'
      );
      await refreshUser();
    } catch (err) {
      setSubmitError(err?.message || 'Unable to submit guide application.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="hb-guide-apply" aria-labelledby="hb-guide-apply-title">
      <div className="hb-guide-apply__container">
        <Link to="/guides" className="hb-guide-apply__back">
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Back to Travel Guides</span>
        </Link>

        <header className="hb-guide-apply__header">
          <p className="hb-eyebrow hb-guide-apply__eyebrow">
            HERITAGE OF BANGLADESH · GUIDE VERIFICATION
          </p>
          <h1 id="hb-guide-apply-title" className="hb-title-2 hb-guide-apply__title">
            {application ? 'Guide Application Status' : 'Apply to Become a Verified Guide'}
          </h1>
          <p className="hb-guide-apply__lead">
            Signed in as <strong>{user?.full_name || user?.email}</strong>. Guide
            verification and the GUIDE role are granted only after administrator review.
          </p>
        </header>

        {status === 'loading' && (
          <div className="hb-guide-apply__card" role="status">
            Loading your guide application status...
          </div>
        )}

        {status === 'error' && (
          <div className="hb-guide-apply__card" role="alert">
            <div className="hb-guide-apply__alert hb-guide-apply__alert--error">
              {loadError}
            </div>
            <Button
              type="button"
              variant="primary"
              onClick={() => loadInitial()}
            >
              Try Again
            </Button>
          </div>
        )}

        {status === 'ready' && application && (
          <div className="hb-guide-apply__card">
            {submitSuccess && (
              <div className="hb-guide-apply__alert hb-guide-apply__alert--success">
                {submitSuccess}
              </div>
            )}

            <span
              className={`hb-guide-apply__status-badge hb-guide-apply__status-badge--${(
                application.status || 'PENDING'
              ).toLowerCase()}`}
            >
              {application.status}
            </span>

            <p>{getStatusDescription(application)}</p>

            <dl className="hb-guide-apply__details">
              <div>
                <dt className="hb-mono hb-guide-apply__detail-label">Primary District</dt>
                <dd className="hb-guide-apply__detail-value">
                  {[application.district_name, application.division_name]
                    .filter(Boolean)
                    .join(', ')}
                </dd>
              </div>
              <div>
                <dt className="hb-mono hb-guide-apply__detail-label">Daily Rate</dt>
                <dd className="hb-guide-apply__detail-value">
                  {formatProductPrice(application.daily_rate)} / day
                </dd>
              </div>
              <div>
                <dt className="hb-mono hb-guide-apply__detail-label">Languages</dt>
                <dd className="hb-guide-apply__detail-value">{application.languages}</dd>
              </div>
              <div>
                <dt className="hb-mono hb-guide-apply__detail-label">Experience</dt>
                <dd className="hb-guide-apply__detail-value">
                  {application.experience_years}{' '}
                  {Number(application.experience_years) === 1 ? 'year' : 'years'}
                </dd>
              </div>
              <div>
                <dt className="hb-mono hb-guide-apply__detail-label">
                  Credential Reference
                </dt>
                <dd className="hb-guide-apply__detail-value">
                  {application.document_reference || 'Not recorded'}
                </dd>
              </div>
              <div>
                <dt className="hb-mono hb-guide-apply__detail-label">Submitted At</dt>
                <dd className="hb-guide-apply__detail-value">
                  {formatDateTime(application.submitted_at)}
                </dd>
              </div>
              {application.reviewed_at && (
                <div>
                  <dt className="hb-mono hb-guide-apply__detail-label">Reviewed At</dt>
                  <dd className="hb-guide-apply__detail-value">
                    {formatDateTime(application.reviewed_at)}
                    {application.reviewer_name ? ` by ${application.reviewer_name}` : ''}
                  </dd>
                </div>
              )}
              {application.notes && (
                <div>
                  <dt className="hb-mono hb-guide-apply__detail-label">
                    Review / Application Notes
                  </dt>
                  <dd className="hb-guide-apply__detail-value">{application.notes}</dd>
                </div>
              )}
              <div style={{ gridColumn: '1 / -1' }}>
                <dt className="hb-mono hb-guide-apply__detail-label">Biography</dt>
                <dd className="hb-guide-apply__detail-value">{application.bio}</dd>
              </div>
            </dl>

            <div className="hb-guide-apply__actions">
              {application.status === 'APPROVED' &&
                (application.has_guide_role || hasRole('GUIDE')) && (
                  <Button variant="brand" to="/guides/me">
                    Manage Guide Profile
                  </Button>
                )}
              <Button variant="secondary" to="/guides">
                Browse Verified Guides
              </Button>
            </div>
          </div>
        )}

        {status === 'ready' && !application && (
          <div className="hb-guide-apply__card">
            {submitError && (
              <div
                className="hb-guide-apply__alert hb-guide-apply__alert--error"
                role="alert"
              >
                {submitError}
              </div>
            )}

            <form className="hb-guide-apply__form" onSubmit={handleSubmit}>
              <label className="hb-guide-apply__field">
                <span className="hb-guide-apply__label">Primary Operating District *</span>
                <select
                  className="hb-guide-apply__select"
                  value={primaryDistrictId}
                  onChange={(e) => setPrimaryDistrictId(e.target.value)}
                  required
                >
                  <option value="">Select primary district...</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                      {d.divisionName ? ` (${d.divisionName})` : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="hb-guide-apply__field">
                <span className="hb-guide-apply__label">Guide Biography *</span>
                <textarea
                  className="hb-guide-apply__textarea"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Describe your regional heritage knowledge, guiding background, and sites you specialize in (minimum 20 characters)..."
                  minLength={20}
                  maxLength={3000}
                  required
                />
                <span className="hb-guide-apply__hint">
                  Minimum 20 characters. Visible on your public guide profile once approved.
                </span>
              </label>

              <div className="hb-guide-apply__row">
                <label className="hb-guide-apply__field">
                  <span className="hb-guide-apply__label">Spoken Languages *</span>
                  <input
                    type="text"
                    className="hb-guide-apply__input"
                    value={languages}
                    onChange={(e) => setLanguages(e.target.value)}
                    placeholder="e.g. Bangla, English, Sylheti"
                    maxLength={255}
                    required
                  />
                </label>

                <label className="hb-guide-apply__field">
                  <span className="hb-guide-apply__label">Experience (Years) *</span>
                  <input
                    type="number"
                    min="0"
                    max="80"
                    step="1"
                    className="hb-guide-apply__input"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    required
                  />
                </label>
              </div>

              <div className="hb-guide-apply__row">
                <label className="hb-guide-apply__field">
                  <span className="hb-guide-apply__label">Daily Rate (BDT) *</span>
                  <input
                    type="number"
                    min="1"
                    max="9999999.99"
                    step="0.01"
                    className="hb-guide-apply__input"
                    value={dailyRate}
                    onChange={(e) => setDailyRate(e.target.value)}
                    placeholder="e.g. 2500"
                    required
                  />
                </label>

                <label className="hb-guide-apply__field">
                  <span className="hb-guide-apply__label">
                    Credential / ID Reference *
                  </span>
                  <input
                    type="text"
                    className="hb-guide-apply__input"
                    value={documentReference}
                    onChange={(e) => setDocumentReference(e.target.value)}
                    placeholder="e.g. Tourism Board Reg # or NID verification ref"
                    minLength={3}
                    maxLength={255}
                    required
                  />
                  <span className="hb-guide-apply__hint">
                    Reviewed by administrators only; not displayed publicly.
                  </span>
                </label>
              </div>

              <div className="hb-guide-apply__expertise-box">
                <div className="hb-guide-apply__expertise-head">
                  <div>
                    <span className="hb-guide-apply__label">
                      Heritage Specialties (Optional)
                    </span>
                    <div className="hb-guide-apply__hint">
                      Add up to 10 specific heritage topics or regions you cover.
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={expertiseList.length >= 10}
                    onClick={handleAddExpertise}
                  >
                    Add Specialty
                  </Button>
                </div>

                {expertiseList.map((item, idx) => (
                  <div key={idx} className="hb-guide-apply__expertise-row">
                    <input
                      type="text"
                      className="hb-guide-apply__input"
                      placeholder="e.g. Terracotta Temple Architecture"
                      value={item.specialty}
                      onChange={(e) =>
                        handleExpertiseChange(idx, 'specialty', e.target.value)
                      }
                      maxLength={120}
                    />
                    <select
                      className="hb-guide-apply__select"
                      value={item.district_id}
                      onChange={(e) =>
                        handleExpertiseChange(idx, 'district_id', e.target.value)
                      }
                    >
                      <option value="">General / All Districts</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => handleRemoveExpertise(idx)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>

              <label className="hb-guide-apply__field">
                <span className="hb-guide-apply__label">
                  Notes for Reviewer (Optional)
                </span>
                <textarea
                  className="hb-guide-apply__textarea"
                  style={{ minHeight: '5rem' }}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional context for the verification reviewer..."
                  maxLength={1000}
                />
              </label>

              <div className="hb-guide-apply__actions">
                <Button type="submit" variant="brand" disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting Application...' : 'Submit Guide Application'}
                </Button>
                <Button variant="secondary" to="/guides">
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
