import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { m, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Calendar,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import ArchivalCountUp from '../components/motion/ArchivalCountUp.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  GUIDE_SORT_OPTIONS,
  fetchDivisionsOptions,
  fetchGuides,
} from '../services/guideService.js';
import { fetchDistrictOptions } from '../services/sellerService.js';
import { formatProductPrice } from '../services/productService.js';
import './GuidesPage.css';

const PAGE_SIZE = 12;

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'HG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatShortDate(isoDate) {
  if (!isoDate) return null;
  const parts = String(isoDate).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function GuidePortrait({ src, name, toneIndex }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <div className={`hb-guide-card__avatar hb-guide-card__avatar--tone-${toneIndex % 3}`}>
        <img
          src={src}
          alt={name || 'Guide portrait'}
          className="hb-guide-card__avatar-img"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`hb-guide-card__avatar hb-guide-card__avatar--monogram hb-guide-card__avatar--tone-${toneIndex % 3}`}
      aria-hidden="true"
    >
      <span>{getInitials(name)}</span>
    </div>
  );
}

export default function GuidesPage() {
  const reduced = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, isLoading: isAuthLoading, hasRole } = useAuth();

  const urlQuery = searchParams.get('q') || '';
  const urlDivisionId = searchParams.get('division_id') || '';
  const urlDistrictId = searchParams.get('district_id') || '';
  const urlLanguage = searchParams.get('language') || '';
  const urlMaxRate = searchParams.get('max_rate') || '';
  const urlSort = searchParams.get('sort') || 'newest';
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [languageInput, setLanguageInput] = useState(urlLanguage);
  const [maxRateInput, setMaxRateInput] = useState(urlMaxRate);

  const [divisions, setDivisions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [guides, setGuides] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
  });

  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    setLanguageInput(urlLanguage);
  }, [urlLanguage]);

  useEffect(() => {
    setMaxRateInput(urlMaxRate);
  }, [urlMaxRate]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchDivisionsOptions({ signal: controller.signal }).catch(() => []),
      fetchDistrictOptions({ signal: controller.signal }).catch(() => []),
    ]).then(([divRows, distRows]) => {
      if (!controller.signal.aborted) {
        setDivisions(divRows);
        setDistricts(distRows);
      }
    });
    return () => controller.abort();
  }, []);

  const filteredDistricts = useMemo(() => {
    if (!urlDivisionId) return districts;
    const divId = Number(urlDivisionId);
    if (!Number.isFinite(divId)) return districts;
    return districts.filter((d) => d.divisionId === divId);
  }, [districts, urlDivisionId]);

  const updateParams = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === '') {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    const controller = new AbortController();
    const offset = (currentPage - 1) * PAGE_SIZE;

    async function load() {
      setStatus('loading');
      setErrorMessage('');
      try {
        const result = await fetchGuides({
          q: urlQuery,
          division_id: urlDivisionId,
          district_id: urlDistrictId,
          language: urlLanguage,
          max_rate: urlMaxRate,
          sort: urlSort,
          limit: PAGE_SIZE,
          offset,
          signal: controller.signal,
        });
        setGuides(result.guides);
        setPagination(result.pagination);
        setStatus('success');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setErrorMessage(err?.message || 'Unable to load travel guides.');
        setStatus('error');
      }
    }

    load();
    return () => controller.abort();
  }, [
    currentPage,
    urlQuery,
    urlDivisionId,
    urlDistrictId,
    urlLanguage,
    urlMaxRate,
    urlSort,
    reloadKey,
  ]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    updateParams({
      q: searchInput.trim() || null,
      language: languageInput.trim() || null,
      max_rate: maxRateInput.trim() || null,
      page: null,
    });
  }

  function handleClearFilters() {
    setSearchInput('');
    setLanguageInput('');
    setMaxRateInput('');
    setSearchParams({});
  }

  const hasActiveFilters = Boolean(
    urlQuery ||
      urlDivisionId ||
      urlDistrictId ||
      urlLanguage ||
      urlMaxRate ||
      (urlSort && urlSort !== 'newest')
  );

  const totalPages = Math.max(
    1,
    Math.ceil((pagination.total || 0) / (pagination.limit || PAGE_SIZE))
  );

  const coveredDivisionsCount = useMemo(() => {
    const set = new Set();
    for (const g of guides) {
      if (g.division_id) set.add(g.division_id);
    }
    return set.size || divisions.length || 8;
  }, [guides, divisions.length]);

  return (
    <section className="hb-guides" aria-labelledby="hb-guides-heading">
      <div className="hb-guides__container">
        <header className="hb-guides__hero">
          <div className="hb-guides__hero-copy">
            <p className="hb-eyebrow hb-guides__eyebrow">
              HERITAGE OF BANGLADESH · LOCAL GUIDES
            </p>
            <p className="hb-bn hb-guides__bn" lang="bn">
              স্থানীয় ভ্রমণ নির্দেশক
            </p>
            <h1 id="hb-guides-heading" className="hb-display hb-guides__title">
              Verified Travel Guides
            </h1>
            <p className="hb-lead hb-guides__lead">
              Travel alongside credentialed regional historians, archaeologists, and
              cultural liaisons across Bangladesh&apos;s eight divisions.
            </p>

            {!isAuthLoading && (
              <div className="hb-guides__cta">
                {isAuthenticated && hasRole('GUIDE') ? (
                  <Button variant="brand" to="/guides/me">
                    Manage Guide Profile
                  </Button>
                ) : (
                  <Button variant="brand" to="/guides/apply">
                    {isAuthenticated ? 'Apply to Become a Guide' : 'Sign in to Apply as a Guide'}
                  </Button>
                )}
              </div>
            )}
          </div>

          <aside className="hb-guides__trust-card" aria-label="Directory credentials summary">
            <div className="hb-guides__trust-head">
              <ShieldCheck size={20} strokeWidth={1.85} aria-hidden="true" />
              <span className="hb-mono hb-guides__trust-label">Verified Credentials</span>
            </div>
            <div className="hb-guides__trust-stats">
              <div className="hb-guides__trust-stat">
                <span className="hb-guides__trust-val">
                  <ArchivalCountUp value={pagination.total || guides.length} />
                </span>
                <span className="hb-mono hb-guides__trust-key">Verified Guides</span>
              </div>
              <div className="hb-guides__trust-stat">
                <span className="hb-guides__trust-val">
                  <ArchivalCountUp value={divisions.length || coveredDivisionsCount} />
                </span>
                <span className="hb-mono hb-guides__trust-key">Divisions Covered</span>
              </div>
            </div>
            <p className="hb-guides__trust-note">
              Every listed specialist completes archive verification and regional
              expertise review prior to public listing.
            </p>
          </aside>
        </header>

        {divisions.length > 0 && (
          <div className="hb-guides__division-strip" role="group" aria-label="Quick division filters">
            <button
              type="button"
              className={`hb-guides__div-chip${!urlDivisionId ? ' is-active' : ''}`}
              aria-pressed={!urlDivisionId}
              onClick={() => updateParams({ division_id: null, district_id: null, page: null })}
            >
              All Divisions
            </button>
            {divisions.map((div) => {
              const isActive = String(div.id) === urlDivisionId;
              return (
                <button
                  key={div.id}
                  type="button"
                  className={`hb-guides__div-chip${isActive ? ' is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() =>
                    updateParams({
                      division_id: isActive ? null : div.id,
                      district_id: null,
                      page: null,
                    })
                  }
                >
                  {div.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="hb-guides__controls">
          <form className="hb-guides__search-form" onSubmit={handleSearchSubmit}>
            <div className="hb-guides__search-box">
              <Search size={16} strokeWidth={1.8} className="hb-guides__search-icon" aria-hidden="true" />
              <input
                type="search"
                className="hb-guides__search-input"
                placeholder="Search by guide name, specialty, district, or language…"
                aria-label="Search travel guides"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  className="hb-guides__search-clear"
                  aria-label="Clear search query"
                  onClick={() => {
                    setSearchInput('');
                    updateParams({ q: null, page: null });
                  }}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
            <Button type="submit" variant="primary">
              Apply Filters
            </Button>
            {hasActiveFilters && (
              <Button type="button" variant="secondary" onClick={handleClearFilters}>
                Reset
              </Button>
            )}
          </form>

          <div className="hb-guides__filter-grid">
            <label className="hb-guides__field">
              <span className="hb-mono hb-guides__label">District</span>
              <select
                className="hb-guides__select"
                value={urlDistrictId}
                onChange={(e) =>
                  updateParams({
                    district_id: e.target.value || null,
                    page: null,
                  })
                }
              >
                <option value="">All Districts</option>
                {filteredDistricts.map((dist) => (
                  <option key={dist.id} value={dist.id}>
                    {dist.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="hb-guides__field">
              <span className="hb-mono hb-guides__label">Language</span>
              <input
                type="text"
                className="hb-guides__input"
                placeholder="Bangla, English…"
                value={languageInput}
                onChange={(e) => setLanguageInput(e.target.value)}
                onBlur={() => {
                  if (languageInput.trim() !== urlLanguage) {
                    updateParams({
                      language: languageInput.trim() || null,
                      page: null,
                    });
                  }
                }}
              />
            </label>

            <label className="hb-guides__field">
              <span className="hb-mono hb-guides__label">Max Rate (BDT)</span>
              <input
                type="number"
                min="1"
                step="100"
                className="hb-guides__input"
                placeholder="Any rate"
                value={maxRateInput}
                onChange={(e) => setMaxRateInput(e.target.value)}
                onBlur={() => {
                  if (maxRateInput.trim() !== urlMaxRate) {
                    updateParams({
                      max_rate: maxRateInput.trim() || null,
                      page: null,
                    });
                  }
                }}
              />
            </label>

            <label className="hb-guides__field">
              <span className="hb-mono hb-guides__label">Sort By</span>
              <select
                className="hb-guides__select"
                value={urlSort}
                onChange={(e) =>
                  updateParams({
                    sort: e.target.value || 'newest',
                    page: null,
                  })
                }
              >
                {GUIDE_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="hb-guides__meta-bar">
          <p className="hb-mono hb-guides__count">
            {status === 'loading'
              ? 'Loading travel guides directory…'
              : `${pagination.total} verified ${pagination.total === 1 ? 'guide' : 'guides'} available`}
          </p>
        </div>

        {status === 'loading' && (
          <div className="hb-guides__state" role="status" aria-live="polite">
            <div className="hb-guides__loading-row">
              <span className="hb-guides__spinner" aria-hidden="true" />
              <span>Fetching verified regional guides…</span>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-guides__state" role="alert">
            <h2 className="hb-h3 hb-guides__state-title">Unable to load Travel Guides</h2>
            <p className="hb-guides__state-text">{errorMessage}</p>
            <Button type="button" variant="primary" onClick={() => setReloadKey((k) => k + 1)}>
              Try Again
            </Button>
          </div>
        )}

        {status === 'success' && guides.length === 0 && (
          <div className="hb-guides__state">
            <h2 className="hb-h3 hb-guides__state-title">
              {hasActiveFilters ? 'No guides match these filters' : 'No verified travel guides yet'}
            </h2>
            <p className="hb-guides__state-text">
              {hasActiveFilters
                ? 'Try clearing your search query, division, language, or daily rate filters.'
                : 'Verified regional guides will appear here once applicants are reviewed and approved.'}
            </p>
            <div className="hb-guides__state-actions">
              {hasActiveFilters && (
                <Button type="button" variant="secondary" onClick={handleClearFilters}>
                  Reset Filters
                </Button>
              )}
              <Button variant="brand" to="/guides/apply">
                Apply to Become a Guide
              </Button>
            </div>
          </div>
        )}

        {status === 'success' && guides.length > 0 && (
          <>
            <div className="hb-guides__grid">
              {guides.map((guide, index) => {
                const rateText = formatProductPrice(guide.daily_rate);
                const locationParts = [guide.district_name, guide.division_name].filter(Boolean);
                const coveredDistricts =
                  Array.isArray(guide.covered_districts) && guide.covered_districts.length > 0
                    ? guide.covered_districts
                    : locationParts.slice(0, 1);
                const nextAvailable =
                  Array.isArray(guide.available_dates) && guide.available_dates.length > 0
                    ? formatShortDate(guide.available_dates[0])
                    : null;
                const languages = String(guide.languages || '')
                  .split(',')
                  .map((v) => v.trim())
                  .filter(Boolean);

                return (
                  <m.article
                    key={guide.id}
                    className="hb-guide-card"
                    initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: reduced ? 0.01 : 0.35,
                      delay: reduced ? 0 : Math.min(index * 0.04, 0.24),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <div className="hb-guide-card__top">
                      <div className="hb-guide-card__identity-group">
                        <GuidePortrait
                          src={guide.avatar_url}
                          name={guide.guide_name}
                          toneIndex={index}
                        />
                        <div className="hb-guide-card__identity">
                          <h2 className="hb-guide-card__name">
                            <Link to={`/guides/${guide.id}`} className="hb-guide-card__name-link">
                              {guide.guide_name || 'Local Guide'}
                            </Link>
                          </h2>
                          {Boolean(guide.is_verified) && (
                            <span className="hb-guide-card__badge">
                              <ShieldCheck size={12} strokeWidth={2.2} aria-hidden="true" />
                              Verified Guide
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="hb-guide-card__rate-box">
                        <span className="hb-guide-card__rate hb-mono">
                          {rateText || '—'}
                        </span>
                        <span className="hb-guide-card__rate-unit hb-mono">per day</span>
                      </div>
                    </div>

                    <div className="hb-guide-card__meta-row">
                      {locationParts.length > 0 && (
                        <span className="hb-guide-card__location">
                          <MapPin size={14} strokeWidth={1.8} aria-hidden="true" />
                          <span>{locationParts.join(', ')}</span>
                        </span>
                      )}
                      {nextAvailable && (
                        <span className="hb-guide-card__avail-pill hb-mono">
                          <Calendar size={12} strokeWidth={2} aria-hidden="true" />
                          Available · {nextAvailable}
                        </span>
                      )}
                    </div>

                    {coveredDistricts.length > 0 && (
                      <p className="hb-guide-card__coverage hb-mono">
                        <span className="hb-guide-card__coverage-label">Available in:</span>{' '}
                        {coveredDistricts.join(' · ')}
                      </p>
                    )}

                    {guide.bio && <p className="hb-guide-card__bio">{guide.bio}</p>}

                    <div className="hb-guide-card__details-row">
                      <span className="hb-guide-card__exp">
                        <Award size={14} strokeWidth={1.8} aria-hidden="true" />
                        {guide.experience_years ?? 0}{' '}
                        {Number(guide.experience_years) === 1 ? 'yr' : 'yrs'} experience
                      </span>
                      {languages.length > 0 && (
                        <div className="hb-guide-card__langs" aria-label="Spoken languages">
                          {languages.map((lang) => (
                            <span key={lang} className="hb-guide-card__lang-pill">
                              {lang}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {Array.isArray(guide.expertise) && guide.expertise.length > 0 && (
                      <div className="hb-guide-card__tags" aria-label="Specialties">
                        {guide.expertise.slice(0, 4).map((item, idx) => (
                          <span key={item.id || idx} className="hb-guide-card__tag">
                            {item.specialty}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="hb-guide-card__footer">
                      <Link to={`/guides/${guide.id}`} className="hb-guide-card__profile-link">
                        <span>View Profile &amp; Contact</span>
                        <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                      </Link>
                    </div>
                  </m.article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <nav className="hb-guides__pagination" aria-label="Guides pagination">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    updateParams({
                      page: currentPage - 1 <= 1 ? null : currentPage - 1,
                    })
                  }
                >
                  Previous
                </Button>
                <span className="hb-mono">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() => updateParams({ page: currentPage + 1 })}
                >
                  Next
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
