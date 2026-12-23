import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  fetchIncomingGuideInquiries,
  fetchMyGuideProfile,
  updateGuideInquiryStatus,
  updateMyGuideProfile,
} from '../services/guideService.js';
import { formatProductPrice } from '../services/productService.js';
import { fetchDistrictOptions } from '../services/sellerService.js';
import './GuideProfilePage.css';

export default function GuideProfilePage() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [districts, setDistricts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');

  const [primaryDistrictId, setPrimaryDistrictId] = useState('');
  const [bio, setBio] = useState('');
  const [languages, setLanguages] = useState('');
  const [experienceYears, setExperienceYears] = useState('0');
  const [dailyRate, setDailyRate] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [expertiseList, setExpertiseList] = useState([]);

  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [inquiries, setInquiries] = useState([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiriesError, setInquiriesError] = useState('');
  const [updatingInquiryId, setUpdatingInquiryId] = useState(null);

  const hydrateForm = useCallback((data) => {
    setProfile(data);
    setPrimaryDistrictId(
      data?.primary_district_id ? String(data.primary_district_id) : ''
    );
    setBio(data?.bio || '');
    setLanguages(data?.languages || '');
    setExperienceYears(String(data?.experience_years ?? 0));
    setDailyRate(data?.daily_rate != null ? String(data.daily_rate) : '');
    setIsActive(Boolean(data?.is_active));
    setExpertiseList(
      Array.isArray(data?.expertise)
        ? data.expertise.map((item) => ({
            specialty: item.specialty || '',
            district_id: item.district_id ? String(item.district_id) : '',
          }))
        : []
    );
  }, []);

  const loadProfile = useCallback(
    async (signal) => {
      setStatus('loading');
      setLoadError('');
      try {
        const [guideData, distData] = await Promise.all([
          fetchMyGuideProfile({ signal }),
          fetchDistrictOptions({ signal }),
        ]);
        hydrateForm(guideData);
        setDistricts(distData);
        setStatus('ready');
        setInquiriesLoading(true);
        setInquiriesError('');
        fetchIncomingGuideInquiries({ signal })
          .then((rows) => {
            if (!signal?.aborted) setInquiries(rows);
          })
          .catch((err) => {
            if (!signal?.aborted && err?.name !== 'AbortError') {
              setInquiriesError(err?.message || 'Unable to load traveler inquiries.');
            }
          })
          .finally(() => {
            if (!signal?.aborted) setInquiriesLoading(false);
          });
      } catch (err) {
        if (err?.name === 'AbortError') return;
        if (err?.status === 403 || err?.status === 404) {
          setLoadError(
            err?.message ||
              'You do not have an approved active guide profile to manage.'
          );
          setStatus('denied');
          return;
        }
        setLoadError(err?.message || 'Unable to load guide profile.');
        setStatus('error');
      }
    },
    [hydrateForm]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProfile(controller.signal);
    return () => controller.abort();
  }, [loadProfile]);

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

  async function handleInquiryDecision(bookingId, nextStatus) {
    if (updatingInquiryId) return;
    setUpdatingInquiryId(bookingId);
    setInquiriesError('');
    try {
      await updateGuideInquiryStatus(bookingId, nextStatus);
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: nextStatus } : item
        )
      );
    } catch (err) {
      setInquiriesError(err?.message || 'Unable to update inquiry status.');
    } finally {
      setUpdatingInquiryId(null);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    if (isSaving) return;
    setSaveError('');
    setSaveSuccess('');

    if (!primaryDistrictId) {
      setSaveError('Please select a primary district.');
      return;
    }
    const cleanBio = bio.trim();
    if (cleanBio.length < 20) {
      setSaveError('Biography must be at least 20 characters.');
      return;
    }
    const cleanLanguages = languages.trim();
    if (cleanLanguages.length < 2) {
      setSaveError('Please specify spoken languages.');
      return;
    }
    const expNum = Number.parseInt(experienceYears, 10);
    if (!Number.isInteger(expNum) || expNum < 0 || expNum > 80) {
      setSaveError('Experience years must be between 0 and 80.');
      return;
    }
    const rateNum = Number(dailyRate);
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      setSaveError('Daily rate must be positive.');
      return;
    }

    const cleanedExpertise = expertiseList
      .map((item) => ({
        specialty: item.specialty.trim(),
        ...(item.district_id ? { district_id: Number(item.district_id) } : {}),
      }))
      .filter((item) => item.specialty.length >= 2);

    setIsSaving(true);
    try {
      const updated = await updateMyGuideProfile({
        primary_district_id: Number(primaryDistrictId),
        bio: cleanBio,
        languages: cleanLanguages,
        experience_years: expNum,
        daily_rate: rateNum,
        is_active: isActive,
        expertise: cleanedExpertise,
      });
      hydrateForm(updated);
      setSaveSuccess('Your guide profile has been updated.');
    } catch (err) {
      setSaveError(err?.message || 'Unable to update guide profile.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      className="hb-guide-profile"
      aria-labelledby="hb-guide-profile-title"
    >
      <div className="hb-guide-profile__container">
        <Link to="/guides" className="hb-guide-profile__back">
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Back to Travel Guides</span>
        </Link>

        <header className="hb-guide-profile__header">
          <div>
            <p className="hb-eyebrow hb-guide-profile__eyebrow">
              VERIFIED GUIDE WORKSPACE
            </p>
            <h1
              id="hb-guide-profile-title"
              className="hb-title-2 hb-guide-profile__title"
            >
              Manage Guide Profile
            </h1>
            <p className="hb-guide-profile__subtitle">
              Update your biography, languages, daily rate, and heritage
              specialties as {user?.full_name || user?.email}.
            </p>
          </div>
          {profile?.guide_id && profile.is_verified && profile.is_active && (
            <div className="hb-guide-profile__header-actions">
              <Button variant="secondary" to={`/guides/${profile.guide_id}`}>
                View Public Profile
              </Button>
            </div>
          )}
        </header>

        {status === 'loading' && (
          <div className="hb-guide-profile__card" role="status">
            Loading guide profile workspace...
          </div>
        )}

        {status === 'denied' && (
          <div className="hb-guide-profile__card" role="alert">
            <div className="hb-guide-profile__alert hb-guide-profile__alert--error">
              {loadError}
            </div>
            <div className="hb-guide-profile__actions">
              <Button variant="primary" to="/guides/apply">
                View Guide Application
              </Button>
              <Button variant="secondary" to="/guides">
                Browse Travel Guides
              </Button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-guide-profile__card" role="alert">
            <div className="hb-guide-profile__alert hb-guide-profile__alert--error">
              {loadError}
            </div>
            <Button type="button" variant="primary" onClick={() => loadProfile()}>
              Try Again
            </Button>
          </div>
        )}

        {status === 'ready' && profile && (
          <div className="hb-guide-profile__card">
            {!profile.is_active && (
              <div
                className="hb-guide-profile__alert"
                style={{
                  borderColor: 'var(--hb-status-caution)',
                  backgroundColor: 'rgba(148, 89, 32, 0.08)',
                  color: 'var(--hb-status-caution)',
                }}
              >
                Your verified guide profile is currently hidden from the public
                directory. Enable the visibility toggle below and save to relist it.
              </div>
            )}
            {saveError && (
              <div
                className="hb-guide-profile__alert hb-guide-profile__alert--error"
                role="alert"
              >
                {saveError}
              </div>
            )}
            {saveSuccess && (
              <div
                className="hb-guide-profile__alert hb-guide-profile__alert--success"
                role="status"
              >
                {saveSuccess}
              </div>
            )}

            <form className="hb-guide-profile__form" onSubmit={handleSave}>
              <label className="hb-guide-profile__field">
                <span className="hb-guide-profile__label">
                  Primary Operating District
                </span>
                <select
                  className="hb-guide-profile__select"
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

              <label className="hb-guide-profile__field">
                <span className="hb-guide-profile__label">Biography</span>
                <textarea
                  className="hb-guide-profile__textarea"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  minLength={20}
                  maxLength={3000}
                  required
                />
              </label>

              <div className="hb-guide-profile__row">
                <label className="hb-guide-profile__field">
                  <span className="hb-guide-profile__label">Spoken Languages</span>
                  <input
                    type="text"
                    className="hb-guide-profile__input"
                    value={languages}
                    onChange={(e) => setLanguages(e.target.value)}
                    maxLength={255}
                    required
                  />
                </label>

                <label className="hb-guide-profile__field">
                  <span className="hb-guide-profile__label">
                    Experience (Years)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="80"
                    step="1"
                    className="hb-guide-profile__input"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    required
                  />
                </label>
              </div>

              <label className="hb-guide-profile__field">
                <span className="hb-guide-profile__label">Daily Rate (BDT)</span>
                <input
                  type="number"
                  min="1"
                  max="500000"
                  step="0.01"
                  className="hb-guide-profile__input"
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                  required
                />
              </label>

              <label className="hb-guide-profile__checkbox-row">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>
                  List my guide profile publicly in the verified Travel Guides
                  directory
                </span>
              </label>

              <div className="hb-guide-profile__expertise-box">
                <div className="hb-guide-profile__expertise-head">
                  <span className="hb-guide-profile__label">
                    Heritage Specialties
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={expertiseList.length >= 10}
                    onClick={handleAddExpertise}
                  >
                    Add Specialty
                  </Button>
                </div>

                {expertiseList.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--hb-text-secondary)' }}>
                    No specialties added yet.
                  </p>
                ) : (
                  expertiseList.map((item, idx) => (
                    <div key={idx} className="hb-guide-profile__expertise-row">
                      <input
                        type="text"
                        className="hb-guide-profile__input"
                        placeholder="Specialty title"
                        value={item.specialty}
                        onChange={(e) =>
                          handleExpertiseChange(idx, 'specialty', e.target.value)
                        }
                        maxLength={120}
                      />
                      <select
                        className="hb-guide-profile__select"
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
                  ))
                )}
              </div>

              <div className="hb-guide-profile__actions">
                <Button type="submit" variant="brand" disabled={isSaving}>
                  {isSaving ? 'Saving Changes...' : 'Save Guide Profile'}
                </Button>
                <Button variant="secondary" to="/profile">
                  Back to Account
                </Button>
              </div>
            </form>
          </div>
        )}

        {status === 'ready' && (
          <section
            className="hb-guide-profile__inquiries"
            aria-labelledby="guide-inquiries-heading"
          >
            <h2 id="guide-inquiries-heading" className="hb-h3 hb-guide-profile__inquiries-title">
              Incoming Traveler Inquiries ({inquiries.length})
            </h2>

            {inquiriesError && (
              <div className="hb-guide-profile__alert hb-guide-profile__alert--error" role="alert">
                {inquiriesError}
              </div>
            )}

            {inquiriesLoading ? (
              <p className="hb-mono" role="status">Loading incoming inquiries…</p>
            ) : inquiries.length === 0 ? (
              <p className="hb-guide-profile__inquiries-empty">
                No traveler inquiries received yet.
              </p>
            ) : (
              <ul className="hb-guide-profile__inquiry-list">
                {inquiries.map((inq) => (
                  <li key={inq.id} className="hb-guide-profile__inquiry-card">
                    <div className="hb-guide-profile__inquiry-head">
                      <div>
                        <strong className="hb-guide-profile__inquiry-name">
                          {inq.traveler_name}
                        </strong>
                        <p className="hb-mono hb-guide-profile__inquiry-meta">
                          {inq.traveler_email}
                          {inq.traveler_phone ? ` · ${inq.traveler_phone}` : ''}
                        </p>
                      </div>
                      <span
                        className={`hb-guide-profile__status-badge hb-guide-profile__status-badge--${String(inq.status || '').toLowerCase()}`}
                      >
                        {inq.status}
                      </span>
                    </div>

                    <p className="hb-mono hb-guide-profile__inquiry-meta">
                      {inq.district_name} · {inq.tour_start_date} to {inq.tour_end_date} ·{' '}
                      {inq.guests_count} {inq.guests_count === 1 ? 'guest' : 'guests'} ·{' '}
                      {formatProductPrice(inq.total_amount)}
                    </p>

                    {inq.special_requests && (
                      <p className="hb-guide-profile__inquiry-msg">{inq.special_requests}</p>
                    )}

                    {inq.status === 'PENDING' && (
                      <div className="hb-guide-profile__inquiry-actions">
                        <Button
                          type="button"
                          variant="brand"
                          disabled={updatingInquiryId === inq.id}
                          onClick={() => handleInquiryDecision(inq.id, 'CONFIRMED')}
                        >
                          Confirm
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={updatingInquiryId === inq.id}
                          onClick={() => handleInquiryDecision(inq.id, 'DECLINED')}
                        >
                          Decline
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </section>
  );
}
