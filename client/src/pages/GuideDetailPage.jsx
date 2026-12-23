import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import {
  ArrowLeft,
  Award,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  Globe,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import PageMeta from '../components/common/PageMeta.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { createGuideBooking, fetchGuideById } from '../services/guideService.js';
import {
  formatProductPrice,
  parsePositiveProductId,
} from '../services/productService.js';
import './GuideDetailPage.css';

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'HG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatReadableDate(isoDate) {
  if (!isoDate) return isoDate;
  const parts = String(isoDate).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

function countDaysInclusive(startIso, endIso) {
  if (!startIso || !endIso) return 0;
  const s = new Date(`${startIso}T00:00:00Z`);
  const e = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  return Math.floor((e.getTime() - s.getTime()) / 86400000) + 1;
}

export default function GuideDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const guideId = parsePositiveProductId(id);

  const [guide, setGuide] = useState(null);
  const [status, setStatus] = useState(guideId ? 'loading' : 'not-found');
  const [errorMessage, setErrorMessage] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [copiedField, setCopiedField] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [guestsCount, setGuestsCount] = useState('1');
  const [specialRequests, setSpecialRequests] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);

  useEffect(() => {
    setImgFailed(false);
  }, [guide?.avatar_url]);

  useEffect(() => {
    if (!guideId) {
      setStatus('not-found');
      setGuide(null);
      return;
    }

    const controller = new AbortController();
    async function load() {
      setStatus('loading');
      setErrorMessage('');
      try {
        const data = await fetchGuideById(guideId, {
          signal: controller.signal,
        });
        if (!data) {
          setStatus('not-found');
          setGuide(null);
          return;
        }
        setGuide(data);
        setDistrictId(data.primary_district_id ? String(data.primary_district_id) : '');
        setStatus('success');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        if (err?.status === 404 || err?.status === 400) {
          setStatus('not-found');
          setGuide(null);
          return;
        }
        setErrorMessage(err?.message || 'Unable to load travel guide profile.');
        setStatus('error');
      }
    }

    load();
    return () => controller.abort();
  }, [guideId, reloadKey, isAuthenticated]);

  const districtOptions = useMemo(() => {
    if (!guide) return [];
    const map = new Map();
    if (guide.primary_district_id && guide.district_name) {
      map.set(String(guide.primary_district_id), guide.district_name);
    }
    for (const item of guide.expertise || []) {
      if (item?.district_id && item?.district_name && !map.has(String(item.district_id))) {
        map.set(String(item.district_id), item.district_name);
      }
    }
    return [...map.entries()].map(([value, label]) => ({ value, label }));
  }, [guide]);

  const locationParts = guide
    ? [guide.district_name, guide.division_name].filter(Boolean)
    : [];
  const rateText = guide ? formatProductPrice(guide.daily_rate) : null;
  const languages = String(guide?.languages || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
  const coveredDistricts =
    Array.isArray(guide?.covered_districts) && guide.covered_districts.length > 0
      ? guide.covered_districts
      : locationParts.slice(0, 1);
  const availableDates = Array.isArray(guide?.available_dates) ? guide.available_dates : [];

  const estimatedDays = countDaysInclusive(startDate, endDate);
  const dailyRateNum = Number(guide?.daily_rate) || 0;
  const estimatedTotal = estimatedDays > 0 ? estimatedDays * dailyRateNum : 0;

  async function handleCopy(field, value) {
    if (!value || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(''), 2000);
    } catch {
      setCopiedField('');
    }
  }

  function handleDatePillClick(dateStr) {
    if (!isAuthenticated || guide?.is_own_profile) return;
    setStartDate(dateStr);
    if (!endDate || endDate < dateStr) {
      setEndDate(dateStr);
    }
    setBookingError('');
  }

  async function handleBookingSubmit(event) {
    event.preventDefault();
    if (isSubmitting || !guide) return;
    setBookingError('');
    setBookingSuccess(null);

    if (!districtId) {
      setBookingError('Please select a district for your tour.');
      return;
    }
    if (!startDate || !endDate) {
      setBookingError('Please select both a start date and an end date.');
      return;
    }
    if (estimatedDays < 1) {
      setBookingError('End date must be on or after the start date.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createGuideBooking(guide.id, {
        district_id: Number(districtId),
        tour_start_date: startDate,
        tour_end_date: endDate,
        guests_count: Number(guestsCount) || 1,
        special_requests: specialRequests.trim() || null,
      });
      setBookingSuccess(created);
      setSpecialRequests('');
    } catch (err) {
      setBookingError(err?.message || 'Unable to submit booking request.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="hb-guide-detail" aria-label="Travel guide profile">
      {status === 'success' && guide && (
        <PageMeta
          title={`${guide.guide_name || 'Local Guide'} — Travel Guide`}
          description={guide.bio ? guide.bio.slice(0, 155) : undefined}
          ogType="profile"
        />
      )}
      {status === 'not-found' && <PageMeta title="Guide Profile Not Found" noIndex />}
      {status === 'error' && <PageMeta title="Unable to Load Guide Profile" noIndex />}

      <div className="hb-guide-detail__container">
        <nav className="hb-guide-detail__breadcrumb hb-mono" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={13} aria-hidden="true" />
          <Link to="/guides">Guides</Link>
          {status === 'success' && guide ? (
            <>
              <ChevronRight size={13} aria-hidden="true" />
              <span aria-current="page">{guide.guide_name}</span>
            </>
          ) : null}
        </nav>

        {status === 'loading' && (
          <div className="hb-guide-detail__state" role="status" aria-live="polite">
            Loading guide profile…
          </div>
        )}

        {status === 'not-found' && (
          <div className="hb-guide-detail__state">
            <h1 className="hb-h2 hb-guide-detail__state-title">Guide Profile Not Found</h1>
            <p className="hb-guide-detail__state-text">
              This travel guide profile does not exist or is not currently listed as a verified active guide.
            </p>
            <Button variant="primary" to="/guides">
              Browse Travel Guides
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-guide-detail__state" role="alert">
            <h1 className="hb-h2 hb-guide-detail__state-title">Unable to Load Profile</h1>
            <p className="hb-guide-detail__state-text">{errorMessage}</p>
            <Button type="button" variant="primary" onClick={() => setReloadKey((k) => k + 1)}>
              Try Again
            </Button>
          </div>
        )}

        {status === 'success' && guide && (
          <div className="hb-guide-detail__layout">
            <article className="hb-guide-detail__main">
              <header className="hb-guide-detail__hero">
                <div className="hb-guide-detail__avatar">
                  {guide.avatar_url && !imgFailed ? (
                    <img
                      src={guide.avatar_url}
                      alt={guide.guide_name || 'Guide portrait'}
                      className="hb-guide-detail__avatar-img"
                      onError={() => setImgFailed(true)}
                    />
                  ) : (
                    <span className="hb-guide-detail__monogram" aria-hidden="true">
                      {getInitials(guide.guide_name)}
                    </span>
                  )}
                </div>

                <div className="hb-guide-detail__hero-copy">
                  <p className="hb-eyebrow hb-guide-detail__eyebrow">
                    Regional Heritage Guide
                  </p>
                  <h1 className="hb-h1 hb-guide-detail__name">
                    {guide.guide_name || 'Local Guide'}
                  </h1>
                  <div className="hb-guide-detail__meta">
                    {locationParts.length > 0 && (
                      <span className="hb-guide-detail__location">
                        <MapPin size={15} strokeWidth={1.8} aria-hidden="true" />
                        <span>{locationParts.join(', ')}</span>
                      </span>
                    )}
                    {Boolean(guide.is_verified) && (
                      <span className="hb-guide-detail__badge">
                        <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
                        Verified Guide
                      </span>
                    )}
                  </div>
                </div>
              </header>

              <section className="hb-guide-detail__section">
                <h2 className="hb-h3 hb-guide-detail__section-title">
                  About &amp; Heritage Background
                </h2>
                <p className="hb-guide-detail__bio">
                  {guide.bio || 'No biography provided.'}
                </p>
              </section>

              {coveredDistricts.length > 0 && (
                <section className="hb-guide-detail__section">
                  <h2 className="hb-h3 hb-guide-detail__section-title">
                    Areas &amp; Districts Covered
                  </h2>
                  <div className="hb-guide-detail__chip-list">
                    {coveredDistricts.map((districtName) => (
                      <span key={districtName} className="hb-guide-detail__chip">
                        <MapPin size={13} aria-hidden="true" />
                        {districtName}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {Array.isArray(guide.expertise) && guide.expertise.length > 0 && (
                <section className="hb-guide-detail__section">
                  <h2 className="hb-h3 hb-guide-detail__section-title">
                    Heritage Specialties
                  </h2>
                  <ul className="hb-guide-detail__expertise">
                    {guide.expertise.map((item) => (
                      <li
                        key={item.id || `${item.specialty}-${item.district_id || 'any'}`}
                        className="hb-guide-detail__expertise-item"
                      >
                        <strong>{item.specialty}</strong>
                        {item.district_name && (
                          <span className="hb-guide-detail__expertise-district">
                            {' '}· {item.district_name}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {languages.length > 0 && (
                <section className="hb-guide-detail__section">
                  <h2 className="hb-h3 hb-guide-detail__section-title">
                    Languages Spoken
                  </h2>
                  <div className="hb-guide-detail__chip-list">
                    {languages.map((lang) => (
                      <span key={lang} className="hb-guide-detail__chip">
                        <Globe size={13} aria-hidden="true" />
                        {lang}
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </article>

            <aside className="hb-guide-detail__sidebar" aria-label="Guide contact and booking">
              <div className="hb-guide-detail__summary-card">
                <div className="hb-guide-detail__rate-block">
                  <span className="hb-mono hb-guide-detail__stat-label">Daily Rate</span>
                  <p className="hb-guide-detail__rate-val">
                    {rateText ? `${rateText}` : 'Not listed'}
                    {rateText ? <span className="hb-guide-detail__rate-unit"> / day</span> : null}
                  </p>
                </div>

                <div className="hb-guide-detail__exp-row">
                  <Award size={16} strokeWidth={1.85} aria-hidden="true" />
                  <span>
                    {guide.experience_years ?? 0}{' '}
                    {Number(guide.experience_years) === 1 ? 'year' : 'years'} field experience
                  </span>
                </div>

                <div className="hb-guide-detail__avail-block">
                  <div className="hb-guide-detail__avail-head">
                    <Calendar size={14} strokeWidth={2} aria-hidden="true" />
                    <span className="hb-mono hb-guide-detail__stat-label">Upcoming Open Dates</span>
                  </div>
                  {availableDates.length > 0 ? (
                    <div className="hb-guide-detail__date-grid">
                      {availableDates.map((dateStr) => {
                        const isPicked = startDate === dateStr;
                        return isAuthenticated && !guide.is_own_profile ? (
                          <button
                            key={dateStr}
                            type="button"
                            className={`hb-guide-detail__date-pill hb-guide-detail__date-pill--btn hb-mono${isPicked ? ' is-selected' : ''}`}
                            onClick={() => handleDatePillClick(dateStr)}
                          >
                            {formatReadableDate(dateStr)}
                          </button>
                        ) : (
                          <span key={dateStr} className="hb-guide-detail__date-pill hb-mono">
                            {formatReadableDate(dateStr)}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="hb-guide-detail__no-dates">
                      No upcoming open dates currently posted.
                    </p>
                  )}
                </div>

                <div className="hb-guide-detail__contact-block">
                  <h2 className="hb-guide-detail__contact-title">Contact &amp; Request Tour</h2>

                  {!isAuthenticated ? (
                    <div className="hb-guide-detail__auth-gate">
                      <p className="hb-guide-detail__auth-note">
                        Sign in to view direct contact details and send a tour inquiry or booking request.
                      </p>
                      <Button
                        variant="brand"
                        to="/login"
                        state={{ from: location.pathname }}
                      >
                        Sign In to Contact Guide
                      </Button>
                    </div>
                  ) : guide.is_own_profile ? (
                    <div className="hb-guide-detail__auth-gate">
                      <p className="hb-guide-detail__auth-note">
                        This is your public guide listing. Manage incoming traveler inquiries from your guide portal.
                      </p>
                      <Button variant="brand" to="/guides/me">
                        Open Guide Portal
                      </Button>
                    </div>
                  ) : (
                    <>
                      {(guide.contact?.email || guide.contact?.phone) && (
                        <div className="hb-guide-detail__direct-contacts">
                          {guide.contact.email && (
                            <div className="hb-guide-detail__contact-row">
                              <a
                                href={`mailto:${guide.contact.email}`}
                                className="hb-guide-detail__contact-btn"
                              >
                                <Mail size={14} aria-hidden="true" />
                                <span>Email Guide</span>
                              </a>
                              <button
                                type="button"
                                className="hb-guide-detail__copy-btn"
                                aria-label="Copy guide email"
                                onClick={() => handleCopy('email', guide.contact.email)}
                              >
                                {copiedField === 'email' ? <Check size={13} /> : <Copy size={13} />}
                                <span>{copiedField === 'email' ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          )}
                          {guide.contact.phone && (
                            <div className="hb-guide-detail__contact-row">
                              <a
                                href={`tel:${guide.contact.phone}`}
                                className="hb-guide-detail__contact-btn"
                              >
                                <Phone size={14} aria-hidden="true" />
                                <span>Call Guide</span>
                              </a>
                              <button
                                type="button"
                                className="hb-guide-detail__copy-btn"
                                aria-label="Copy guide phone"
                                onClick={() => handleCopy('phone', guide.contact.phone)}
                              >
                                {copiedField === 'phone' ? <Check size={13} /> : <Copy size={13} />}
                                <span>{copiedField === 'phone' ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <form className="hb-guide-detail__form" onSubmit={handleBookingSubmit}>
                        <label className="hb-guide-detail__field">
                          <span className="hb-mono hb-guide-detail__field-label">District</span>
                          <select
                            className="hb-guide-detail__input"
                            value={districtId}
                            onChange={(e) => setDistrictId(e.target.value)}
                            required
                            disabled={isSubmitting}
                          >
                            {districtOptions.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        <div className="hb-guide-detail__form-row">
                          <label className="hb-guide-detail__field">
                            <span className="hb-mono hb-guide-detail__field-label">Start Date</span>
                            <input
                              type="date"
                              className="hb-guide-detail__input"
                              min={getTodayIso()}
                              value={startDate}
                              onChange={(e) => {
                                setStartDate(e.target.value);
                                if (!endDate || endDate < e.target.value) {
                                  setEndDate(e.target.value);
                                }
                              }}
                              required
                              disabled={isSubmitting}
                            />
                          </label>
                          <label className="hb-guide-detail__field">
                            <span className="hb-mono hb-guide-detail__field-label">End Date</span>
                            <input
                              type="date"
                              className="hb-guide-detail__input"
                              min={startDate || getTodayIso()}
                              value={endDate}
                              onChange={(e) => setEndDate(e.target.value)}
                              required
                              disabled={isSubmitting}
                            />
                          </label>
                        </div>

                        <label className="hb-guide-detail__field">
                          <span className="hb-mono hb-guide-detail__field-label">Guests (1–20)</span>
                          <input
                            type="number"
                            min="1"
                            max="20"
                            className="hb-guide-detail__input"
                            value={guestsCount}
                            onChange={(e) => setGuestsCount(e.target.value)}
                            required
                            disabled={isSubmitting}
                          />
                        </label>

                        <label className="hb-guide-detail__field">
                          <span className="hb-mono hb-guide-detail__field-label">
                            Message / Tour Notes
                          </span>
                          <textarea
                            rows={3}
                            maxLength={1000}
                            className="hb-guide-detail__input hb-guide-detail__textarea"
                            placeholder="Share sites you'd like to visit, pacing, or questions…"
                            value={specialRequests}
                            onChange={(e) => setSpecialRequests(e.target.value)}
                            disabled={isSubmitting}
                          />
                        </label>

                        {estimatedDays > 0 && (
                          <p className="hb-guide-detail__estimate hb-mono">
                            {estimatedDays} {estimatedDays === 1 ? 'day' : 'days'} × {rateText} ={' '}
                            <strong>{formatProductPrice(estimatedTotal)}</strong>
                          </p>
                        )}

                        {bookingError && (
                          <p className="hb-guide-detail__alert hb-guide-detail__alert--error" role="alert">
                            {bookingError}
                          </p>
                        )}

                        {bookingSuccess && (
                          <div className="hb-guide-detail__alert hb-guide-detail__alert--success" role="status">
                            <strong>Request #{bookingSuccess.id} sent</strong> ({bookingSuccess.status}).{' '}
                            View status anytime in <Link to="/profile">your profile</Link>.
                          </div>
                        )}

                        <Button type="submit" variant="brand" disabled={isSubmitting}>
                          <Send size={14} aria-hidden="true" />
                          <span>{isSubmitting ? 'Sending Request…' : 'Send Tour Request'}</span>
                        </Button>
                      </form>
                    </>
                  )}
                </div>

                <div className="hb-guide-detail__verif-note">
                  <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
                  <p>
                    Credentials reviewed and approved through Heritage of Bangladesh archive verification.
                  </p>
                </div>

                <div className="hb-guide-detail__actions">
                  <Button
                    variant="secondary"
                    to={guide.district_slug ? `/destinations?district=${encodeURIComponent(guide.district_slug)}` : '/destinations'}
                  >
                    Browse Destinations in {guide.district_name || 'Region'}
                  </Button>
                  <Button variant="secondary" to="/guides">
                    <ArrowLeft size={14} aria-hidden="true" />
                    Back to All Guides
                  </Button>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
