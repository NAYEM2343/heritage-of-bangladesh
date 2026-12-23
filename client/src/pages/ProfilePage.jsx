import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Camera, Compass, Pencil, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import {
  fetchUserProfile,
  updateUserProfile,
  uploadUserAvatar,
} from '../services/userService.js';
import { fetchDestinationDistricts } from '../services/heritageService.js';
import {
  cancelMyGuideBooking,
  fetchMyGuideBookings,
} from '../services/guideService.js';
import { formatProductPrice } from '../services/productService.js';
import Button from '../components/ui/Button.jsx';
import ArchivalCountUp from '../components/motion/ArchivalCountUp.jsx';
import './ProfilePage.css';

const ALLOWED_AVATAR_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const TOTAL_DISTRICTS = 64;

function formatMemberSince(isoDate) {
  if (!isoDate) return 'Unavailable';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Unavailable';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateInputValue(value) {
  if (!value) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function formatDisplayDate(value) {
  const iso = formatDateInputValue(value);
  if (!iso) return 'Not provided';
  const [y, m, d] = iso.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function getInitials(name) {
  const clean = typeof name === 'string' ? name.trim() : '';
  if (!clean) return 'HB';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function ProfilePage() {
  const { user, hasRole, logout, refreshUser, updateUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(user || null);
  const [districts, setDistricts] = useState([]);
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionError, setActionError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [homeDistrictId, setHomeDistrictId] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [profileFeedback, setProfileFeedback] = useState({ type: '', message: '' });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const fileInputRef = useRef(null);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState('');
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarFeedback, setAvatarFeedback] = useState({ type: '', message: '' });

  const [guideBookings, setGuideBookings] = useState([]);
  const [guideBookingsError, setGuideBookingsError] = useState('');
  const [cancellingBookingId, setCancellingBookingId] = useState(null);

  const hydrateForm = useCallback((record) => {
    if (!record) return;
    setFullName(record.full_name || '');
    setPhone(record.phone || '');
    setBio(record.bio || '');
    setHomeDistrictId(
      record.home_district_id !== null && record.home_district_id !== undefined
        ? String(record.home_district_id)
        : ''
    );
    setDateOfBirth(formatDateInputValue(record.date_of_birth));
    setFieldErrors({});
  }, []);

  const userId = user?.id ?? null;
  const userRef = useRef(user);
  userRef.current = user;
  const loadedUserIdRef = useRef(null);

  const loadData = useCallback(
    async (signal) => {
      setLoadState('loading');
      setLoadError('');
      try {
        const [profileData, districtRows] = await Promise.all([
          fetchUserProfile({ signal }),
          fetchDestinationDistricts({ signal }).catch((err) => {
            if (err?.name === 'AbortError') throw err;
            return [];
          }),
        ]);
        if (signal?.aborted) return;
        const resolved = profileData || userRef.current || null;
        setProfile(resolved);
        if (profileData) {
          updateUser(profileData);
          hydrateForm(profileData);
        }
        setDistricts(Array.isArray(districtRows) ? districtRows : []);
        setLoadState('ready');
        fetchMyGuideBookings({ signal })
          .then((rows) => {
            if (!signal?.aborted) setGuideBookings(rows);
          })
          .catch((err) => {
            if (!signal?.aborted && err?.name !== 'AbortError') {
              setGuideBookingsError(err?.message || 'Unable to load guide requests.');
            }
          });
      } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError') return;
        setLoadError(error?.message || 'Unable to load full profile details.');
        setLoadState('error');
      }
    },
    [updateUser, hydrateForm]
  );

  useEffect(() => {
    if (loadedUserIdRef.current === userId) return undefined;
    loadedUserIdRef.current = userId;
    const controller = new AbortController();
    loadData(controller.signal);
    return () => {
      controller.abort();
      if (controller.signal.aborted) {
        loadedUserIdRef.current = null;
      }
    };
  }, [userId, loadData]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  const sortedDistricts = useMemo(
    () =>
      [...districts].sort((a, b) =>
        a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
      ),
    [districts]
  );

  function resetSelectedAvatar() {
    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }
    setAvatarPreviewUrl('');
    setSelectedAvatarFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleAvatarChange(event) {
    const file = event.target.files?.[0];
    setAvatarFeedback({ type: '', message: '' });
    if (!file) {
      resetSelectedAvatar();
      return;
    }

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      resetSelectedAvatar();
      setAvatarFeedback({
        type: 'error',
        message: 'Only JPG, PNG, WEBP, and GIF images are supported.',
      });
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      resetSelectedAvatar();
      setAvatarFeedback({
        type: 'error',
        message: 'Avatar image must be 5 MB or smaller.',
      });
      return;
    }

    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }
    setSelectedAvatarFile(file);
    setAvatarPreviewUrl(URL.createObjectURL(file));
  }

  async function handleAvatarUpload() {
    if (!selectedAvatarFile || isUploadingAvatar) return;
    setIsUploadingAvatar(true);
    setAvatarFeedback({ type: '', message: '' });
    try {
      const result = await uploadUserAvatar(selectedAvatarFile);
      const nextAvatarUrl = result?.avatar_url;
      if (nextAvatarUrl) {
        setFailedAvatarUrl('');
        setProfile((prev) => ({ ...(prev || {}), avatar_url: nextAvatarUrl }));
        updateUser({ avatar_url: nextAvatarUrl });
      }
      resetSelectedAvatar();
      setAvatarFeedback({
        type: 'success',
        message: result?.message || 'Profile photo updated.',
      });
    } catch (error) {
      setAvatarFeedback({
        type: 'error',
        message: error?.message || 'Failed to upload profile photo.',
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  function validateProfileForm() {
    const errors = {};
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanBio = bio.trim();
    const cleanDob = dateOfBirth.trim();

    if (!cleanName) {
      errors.full_name = 'Full name is required.';
    } else if (cleanName.length > 120) {
      errors.full_name = 'Full name must not exceed 120 characters.';
    }

    if (cleanPhone.length > 25) {
      errors.phone = 'Phone must not exceed 25 characters.';
    }

    if (cleanBio.length > 2000) {
      errors.bio = 'Bio must not exceed 2000 characters.';
    }

    if (cleanDob) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
        errors.date_of_birth = 'Use a valid YYYY-MM-DD date.';
      } else if (cleanDob > getTodayIso()) {
        errors.date_of_birth = 'Date of birth cannot be in the future.';
      }
    }

    return {
      errors,
      payload: {
        full_name: cleanName,
        phone: cleanPhone === '' ? null : cleanPhone,
        bio: cleanBio === '' ? null : cleanBio,
        home_district_id: homeDistrictId === '' ? null : Number(homeDistrictId),
        date_of_birth: cleanDob === '' ? null : cleanDob,
      },
    };
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    if (isSavingProfile) return;

    const { errors, payload } = validateProfileForm();
    setFieldErrors(errors);
    setProfileFeedback({ type: '', message: '' });
    if (Object.keys(errors).length > 0) return;

    setIsSavingProfile(true);
    try {
      const updatedUser = await updateUserProfile(payload);
      if (updatedUser) {
        setProfile(updatedUser);
        updateUser(updatedUser);
        hydrateForm(updatedUser);
      }
      setIsEditing(false);
      setProfileFeedback({
        type: 'success',
        message: 'Your profile changes have been saved.',
      });
    } catch (error) {
      setProfileFeedback({
        type: 'error',
        message: error?.message || 'Unable to save profile changes.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleCancelGuideBooking(bookingId) {
    if (cancellingBookingId) return;
    setCancellingBookingId(bookingId);
    setGuideBookingsError('');
    try {
      await cancelMyGuideBooking(bookingId);
      setGuideBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: 'CANCELLED' } : item
        )
      );
    } catch (error) {
      setGuideBookingsError(error?.message || 'Unable to cancel booking request.');
    } finally {
      setCancellingBookingId(null);
    }
  }

  async function handleLogout() {
    if (isLoggingOut) return;
    setActionError('');
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      setActionError(error?.message || 'Unable to log out cleanly.');
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleRefresh() {
    if (isRefreshing) return;
    setActionError('');
    setProfileFeedback({ type: '', message: '' });
    setIsRefreshing(true);
    try {
      const [freshProfile] = await Promise.all([
        fetchUserProfile(),
        refreshUser(),
      ]);
      if (freshProfile) {
        setProfile(freshProfile);
        updateUser(freshProfile);
        hydrateForm(freshProfile);
      }
      setLoadState('ready');
      setLoadError('');
    } catch (error) {
      setActionError(error?.message || 'Unable to refresh profile.');
    } finally {
      setIsRefreshing(false);
    }
  }

  const activeUser = profile || user;
  const homeLocation = activeUser?.home_district_name
    ? activeUser.home_division_name
      ? `${activeUser.home_district_name}, ${activeUser.home_division_name}`
      : activeUser.home_district_name
    : 'Not set';

  const displayAvatarSrc =
    avatarPreviewUrl ||
    (activeUser?.avatar_url && activeUser.avatar_url !== failedAvatarUrl
      ? activeUser.avatar_url
      : '');

  const visitedCount = Number(activeUser?.visited_districts_count) || 0;
  const completionPercent = Math.min(
    100,
    Math.round((visitedCount / TOTAL_DISTRICTS) * 1000) / 10
  );

  return (
    <section className="hb-profile-page" aria-labelledby="profile-heading">
      <div className="hb-profile-page__container">
        <div className="hb-profile-card">
          <div className="hb-profile-card__header">
            <div className="hb-profile-identity">
              <div className="hb-profile-avatar-block">
                <div className="hb-profile-avatar">
                  {displayAvatarSrc ? (
                    <img
                      src={displayAvatarSrc}
                      alt={`${activeUser?.full_name || 'Member'} profile photo`}
                      className="hb-profile-avatar__img"
                      onError={() => {
                        if (!avatarPreviewUrl && activeUser?.avatar_url) {
                          setFailedAvatarUrl(activeUser.avatar_url);
                        }
                      }}
                    />
                  ) : (
                    <span
                      className="hb-profile-avatar__monogram"
                      aria-hidden="true"
                    >
                      {getInitials(activeUser?.full_name)}
                    </span>
                  )}
                </div>

                <div className="hb-profile-avatar-controls">
                  <input
                    ref={fileInputRef}
                    id="profile-avatar-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hb-profile__sr-only"
                    onChange={handleAvatarChange}
                    disabled={isUploadingAvatar}
                  />
                  <label
                    htmlFor="profile-avatar-input"
                    className={`hb-profile-upload-trigger${
                      isUploadingAvatar ? ' hb-profile-upload-trigger--disabled' : ''
                    }`}
                  >
                    <Camera size={14} aria-hidden="true" />
                    <span>{activeUser?.avatar_url ? 'Change Photo' : 'Upload Photo'}</span>
                  </label>
                  {selectedAvatarFile && (
                    <div className="hb-profile-avatar-pending">
                      <Button
                        type="button"
                        variant="brand"
                        onClick={handleAvatarUpload}
                        disabled={isUploadingAvatar}
                      >
                        {isUploadingAvatar ? 'Uploading…' : 'Save Photo'}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          resetSelectedAvatar();
                          setAvatarFeedback({ type: '', message: '' });
                        }}
                        disabled={isUploadingAvatar}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="hb-profile-identity__meta">
                <h1 id="profile-heading" className="hb-h1 hb-profile-card__title">
                  {activeUser?.full_name || 'Archive Member'}
                </h1>
                <p className="hb-prose hb-profile-card__email">
                  {activeUser?.email}
                </p>
                <div className="hb-profile-card__roles" aria-label="Assigned roles">
                  {(activeUser?.roles?.length
                    ? activeUser.roles
                    : ['REGISTERED_USER']
                  ).map((roleCode) => (
                    <span key={roleCode} className="hb-profile-role-badge">
                      {roleCode}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="hb-profile-header-cta">
              <Button
                type="button"
                variant={isEditing ? 'secondary' : 'brand'}
                onClick={() => {
                  setProfileFeedback({ type: '', message: '' });
                  if (isEditing) {
                    hydrateForm(activeUser);
                    setIsEditing(false);
                  } else {
                    hydrateForm(activeUser);
                    setIsEditing(true);
                  }
                }}
              >
                {isEditing ? (
                  <>
                    <X size={16} aria-hidden="true" />
                    <span>Cancel Edit</span>
                  </>
                ) : (
                  <>
                    <Pencil size={16} aria-hidden="true" />
                    <span>Edit Profile</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          <div aria-live="polite">
            {avatarFeedback.message && (
              <div
                className={`hb-profile-alert hb-profile-alert--${avatarFeedback.type}`}
                role={avatarFeedback.type === 'error' ? 'alert' : 'status'}
              >
                {avatarFeedback.message}
              </div>
            )}

            {profileFeedback.message && (
              <div
                className={`hb-profile-alert hb-profile-alert--${profileFeedback.type}`}
                role={profileFeedback.type === 'error' ? 'alert' : 'status'}
              >
                {profileFeedback.message}
              </div>
            )}

            {actionError && (
              <div className="hb-profile-alert hb-profile-alert--error" role="alert">
                {actionError}
              </div>
            )}

            {loadState === 'error' && (
              <div className="hb-profile-alert hb-profile-alert--error" role="alert">
                <span>{loadError}</span>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => loadData()}
                >
                  Retry
                </Button>
              </div>
            )}
          </div>

          <section
            className="hb-profile-passport"
            aria-labelledby="profile-passport-heading"
          >
            <div className="hb-profile-passport__info">
              <div className="hb-profile-passport__heading-row">
                <Compass size={18} aria-hidden="true" />
                <h2
                  id="profile-passport-heading"
                  className="hb-h3 hb-profile-passport__title"
                >
                  Visited Districts Passport
                </h2>
              </div>
              <p className="hb-profile-passport__count">
                <strong className="hb-profile-passport__num">
                  <ArchivalCountUp value={visitedCount} /> / {TOTAL_DISTRICTS}
                </strong>{' '}
                Districts Visited ({completionPercent}%)
              </p>
              <div
                className="hb-profile-passport__track"
                role="progressbar"
                aria-label="Visited districts progress"
                aria-valuenow={visitedCount}
                aria-valuemin={0}
                aria-valuemax={TOTAL_DISTRICTS}
              >
                <div
                  className="hb-profile-passport__fill"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
            </div>
            <Button variant="brand" to="/profile/visited">
              Open Passport
            </Button>
          </section>

          {isEditing ? (
            <form
              className="hb-profile-form"
              onSubmit={handleSaveProfile}
              noValidate
              aria-label="Edit profile"
            >
              <h2 className="hb-h3 hb-profile-form__title">Edit Member Details</h2>

              <div className="hb-profile-form__grid">
                <div className="hb-profile-form__field">
                  <label htmlFor="profile-full-name" className="hb-profile-form__label">
                    Full Name
                  </label>
                  <input
                    id="profile-full-name"
                    type="text"
                    required
                    maxLength={120}
                    className="hb-profile-form__input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={isSavingProfile}
                    aria-invalid={Boolean(fieldErrors.full_name)}
                  />
                  {fieldErrors.full_name && (
                    <p className="hb-profile-form__error" role="alert">
                      {fieldErrors.full_name}
                    </p>
                  )}
                </div>

                <div className="hb-profile-form__field">
                  <label htmlFor="profile-phone" className="hb-profile-form__label">
                    Phone Number
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    maxLength={25}
                    placeholder="e.g. +8801712345678"
                    className="hb-profile-form__input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={isSavingProfile}
                    aria-invalid={Boolean(fieldErrors.phone)}
                  />
                  {fieldErrors.phone && (
                    <p className="hb-profile-form__error" role="alert">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div className="hb-profile-form__field">
                  <label htmlFor="profile-dob" className="hb-profile-form__label">
                    Date of Birth
                  </label>
                  <input
                    id="profile-dob"
                    type="date"
                    max={getTodayIso()}
                    className="hb-profile-form__input"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    disabled={isSavingProfile}
                    aria-invalid={Boolean(fieldErrors.date_of_birth)}
                  />
                  {fieldErrors.date_of_birth && (
                    <p className="hb-profile-form__error" role="alert">
                      {fieldErrors.date_of_birth}
                    </p>
                  )}
                </div>

                <div className="hb-profile-form__field">
                  <label htmlFor="profile-home-district" className="hb-profile-form__label">
                    Home District
                  </label>
                  <select
                    id="profile-home-district"
                    className="hb-profile-form__select"
                    value={homeDistrictId}
                    onChange={(e) => setHomeDistrictId(e.target.value)}
                    disabled={isSavingProfile}
                  >
                    <option value="">Not specified</option>
                    {sortedDistricts.map((district) => (
                      <option key={district.id} value={String(district.id)}>
                        {district.divisionName
                          ? `${district.name} (${district.divisionName})`
                          : district.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="hb-profile-form__field">
                <div className="hb-profile-form__label-row">
                  <label htmlFor="profile-bio" className="hb-profile-form__label">
                    Traveler Bio
                  </label>
                  <span className="hb-mono hb-profile-form__counter">
                    {bio.length} / 2000
                  </span>
                </div>
                <textarea
                  id="profile-bio"
                  maxLength={2000}
                  rows={4}
                  placeholder="Share your interest in regional heritage, crafts, or travel..."
                  className="hb-profile-form__textarea"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  disabled={isSavingProfile}
                  aria-invalid={Boolean(fieldErrors.bio)}
                />
                {fieldErrors.bio && (
                  <p className="hb-profile-form__error" role="alert">
                    {fieldErrors.bio}
                  </p>
                )}
              </div>

              <div className="hb-profile-form__actions">
                <Button
                  type="submit"
                  variant="brand"
                  disabled={isSavingProfile}
                >
                  {isSavingProfile ? 'Saving Changes…' : 'Save Changes'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    hydrateForm(activeUser);
                    setIsEditing(false);
                    setProfileFeedback({ type: '', message: '' });
                  }}
                  disabled={isSavingProfile}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div className="hb-profile-grid">
                <div className="hb-profile-item">
                  <span className="hb-mono hb-profile-item__label">
                    Account Status
                  </span>
                  <p className="hb-profile-item__value">
                    {activeUser?.account_status || 'ACTIVE'}
                  </p>
                </div>

                <div className="hb-profile-item">
                  <span className="hb-mono hb-profile-item__label">Phone</span>
                  <p className="hb-profile-item__value">
                    {activeUser?.phone || 'Not provided'}
                  </p>
                </div>

                <div className="hb-profile-item">
                  <span className="hb-mono hb-profile-item__label">
                    Home District
                  </span>
                  <p className="hb-profile-item__value">{homeLocation}</p>
                </div>

                <div className="hb-profile-item">
                  <span className="hb-mono hb-profile-item__label">
                    Date of Birth
                  </span>
                  <p className="hb-profile-item__value">
                    {formatDisplayDate(activeUser?.date_of_birth)}
                  </p>
                </div>

                <div className="hb-profile-item">
                  <span className="hb-mono hb-profile-item__label">
                    Member Since
                  </span>
                  <p className="hb-profile-item__value">
                    {formatMemberSince(activeUser?.created_at)}
                  </p>
                </div>

                <div className="hb-profile-item">
                  <span className="hb-mono hb-profile-item__label">
                    Email Address
                  </span>
                  <p className="hb-profile-item__value">
                    {activeUser?.email || 'Unavailable'}
                  </p>
                </div>
              </div>

              <div className="hb-profile-bio">
                <span className="hb-mono hb-profile-item__label">Bio</span>
                <p className="hb-prose hb-profile-bio__text">
                  {activeUser?.bio || 'No traveler bio added yet.'}
                </p>
              </div>
            </>
          )}

          {loadState === 'loading' && (
            <p className="hb-mono hb-profile-loading" role="status">
              Refreshing account record…
            </p>
          )}

          <section
            className="hb-profile-bookings"
            aria-labelledby="profile-guide-bookings-heading"
          >
            <h2 id="profile-guide-bookings-heading" className="hb-h3 hb-profile-bookings__title">
              My Guide Requests ({guideBookings.length})
            </h2>
            {guideBookingsError && (
              <p className="hb-profile-alert hb-profile-alert--error" role="alert">
                {guideBookingsError}
              </p>
            )}
            {guideBookings.length === 0 ? (
              <p className="hb-profile-bookings__empty">
                No tour guide requests sent yet.
              </p>
            ) : (
              <ul className="hb-profile-bookings__list">
                {guideBookings.map((booking) => (
                  <li key={booking.id} className="hb-profile-bookings__item">
                    <div className="hb-profile-bookings__head">
                      <strong>{booking.guide_name}</strong>
                      <span
                        className={`hb-profile-bookings__badge hb-profile-bookings__badge--${String(booking.status || '').toLowerCase()}`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <p className="hb-mono hb-profile-bookings__meta">
                      {booking.district_name} · {booking.tour_start_date} to{' '}
                      {booking.tour_end_date} · {formatProductPrice(booking.total_amount)}
                    </p>
                    {booking.status === 'PENDING' && (
                      <div>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={cancellingBookingId === booking.id}
                          onClick={() => handleCancelGuideBooking(booking.id)}
                        >
                          {cancellingBookingId === booking.id
                            ? 'Cancelling…'
                            : 'Cancel Request'}
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="hb-profile-actions">
            <Button
              type="button"
              variant="brand"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? 'Signing out…' : 'Sign out'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleRefresh}
              disabled={isRefreshing || isLoggingOut}
            >
              {isRefreshing ? 'Refreshing…' : 'Refresh Profile'}
            </Button>
            <Button variant="secondary" to="/cart">
              Shopping Cart
            </Button>
            <Button variant="secondary" to="/orders">
              My Orders
            </Button>
            <Button variant="secondary" to="/community">
              Community Discussions
            </Button>
            {activeUser?.id && (
              <Button variant="secondary" to={`/community/members/${activeUser.id}`}>
                Public Member Profile
              </Button>
            )}
            {hasRole('GUIDE') ? (
              <Button variant="secondary" to="/guides/me">
                Manage Guide Profile
              </Button>
            ) : (
              <Button variant="secondary" to="/guides/apply">
                Guide Application
              </Button>
            )}
            {hasRole('SELLER') ? (
              <Button variant="secondary" to="/marketplace/seller">
                Open Seller Dashboard
              </Button>
            ) : (
              <Button variant="secondary" to="/marketplace/sell">
                Become a Seller
              </Button>
            )}
            {hasRole('ADMIN') && (
              <Button variant="primary" to="/admin">
                Open Admin Workspace
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
