import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { MapPin, ShieldCheck, User } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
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

function GuideAvatar({ src, alt }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <User size={28} strokeWidth={1.5} aria-hidden="true" />;
  }

  return (
    <img
      src={src}
      alt={alt}
      className="hb-guide-card__avatar-img"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export default function GuidesPage() {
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
    const selectedDivision = divisions.find(
      (d) => String(d.id) === String(urlDivisionId)
    );
    if (!selectedDivision) return districts;
    return districts.filter((d) => d.divisionName === selectedDivision.name);
  }, [districts, divisions, urlDivisionId]);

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

  return (
    <section className="hb-guides" aria-labelledby="hb-guides-heading">
      <div className="hb-guides__container">
        <header className="hb-guides__header">
          <p className="hb-eyebrow hb-guides__eyebrow">
            HERITAGE OF BANGLADESH · LOCAL GUIDES
          </p>
          <h1 id="hb-guides-heading" className="hb-title-1 hb-guides__title">
            Verified Travel Guides
          </h1>
          <p className="hb-bn hb-guides__bn" lang="bn">
            স্থানীয় ভ্রমণ নির্দেশক
          </p>
          <p className="hb-lead hb-guides__lead">
            Connect with verified regional heritage guides across Bangladesh&apos;s
            divisions and districts. Only guides approved through archive
            verification appear in this public directory.
          </p>

          {!isAuthLoading && (
            <div className="hb-guides__cta">
              {isAuthenticated && hasRole('GUIDE') ? (
                <Button variant="brand" to="/guides/me">
                  Manage Guide Profile
                </Button>
              ) : (
                <Button variant="secondary" to="/guides/apply">
                  {isAuthenticated ? 'Apply as a Local Guide' : 'Sign in to Apply as a Guide'}
                </Button>
              )}
            </div>
          )}
        </header>

        <div className="hb-guides__controls">
          <form className="hb-guides__search-form" onSubmit={handleSearchSubmit}>
            <input
              type="search"
              className="hb-guides__input hb-guides__input--search"
              placeholder="Search guide name, bio, or spoken languages..."
              aria-label="Search travel guides"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="primary">
              Apply Search &amp; Filters
            </Button>
            {hasActiveFilters && (
              <Button type="button" variant="secondary" onClick={handleClearFilters}>
                Clear All
              </Button>
            )}
          </form>

          <div className="hb-guides__filter-grid">
            <label className="hb-guides__field">
              <span className="hb-mono hb-guides__label">Division</span>
              <select
                className="hb-guides__select"
                value={urlDivisionId}
                onChange={(e) =>
                  updateParams({
                    division_id: e.target.value || null,
                    district_id: null,
                    page: null,
                  })
                }
              >
                <option value="">All Divisions</option>
                {divisions.map((div) => (
                  <option key={div.id} value={div.id}>
                    {div.name}
                  </option>
                ))}
              </select>
            </label>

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
                placeholder="e.g. Bangla, English"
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
              <span className="hb-mono hb-guides__label">Max Daily Rate (BDT)</span>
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
              ? 'Loading travel guides directory...'
              : `${pagination.total} verified ${
                  pagination.total === 1 ? 'guide' : 'guides'
                } available`}
          </p>
        </div>

        {status === 'loading' && (
          <div className="hb-guides__state" role="status" aria-live="polite">
            <div className="hb-guides__loading-row">
              <span className="hb-guides__spinner" aria-hidden="true" />
              <span>Fetching verified regional guides...</span>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-guides__state" role="alert">
            <h2 className="hb-title-3 hb-guides__state-title">
              Unable to load Travel Guides
            </h2>
            <p className="hb-guides__state-text">{errorMessage}</p>
            <Button
              type="button"
              variant="primary"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Try Again
            </Button>
          </div>
        )}

        {status === 'success' && guides.length === 0 && (
          <div className="hb-guides__state">
            <h2 className="hb-title-3 hb-guides__state-title">
              {hasActiveFilters
                ? 'No guides match these filters'
                : 'No verified travel guides yet'}
            </h2>
            <p className="hb-guides__state-text">
              {hasActiveFilters
                ? 'Try clearing your search query, location, language, or daily rate filters.'
                : 'Verified regional guides will appear here once applicants are reviewed and approved by an administrator.'}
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
              {guides.map((guide) => {
                const rateText = formatProductPrice(guide.daily_rate);
                const locationParts = [
                  guide.district_name,
                  guide.division_name,
                ].filter(Boolean);

                return (
                  <article key={guide.id} className="hb-guide-card">
                    <div className="hb-guide-card__top">
                      <div className="hb-guide-card__avatar">
                        <GuideAvatar
                          src={guide.avatar_url}
                          alt={guide.guide_name || 'Guide avatar'}
                        />
                      </div>

                      <div className="hb-guide-card__identity">
                        <h2 className="hb-guide-card__name">
                          {guide.guide_name || 'Local Guide'}
                        </h2>
                        {locationParts.length > 0 && (
                          <div className="hb-guide-card__location">
                            <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
                            <span>{locationParts.join(', ')}</span>
                          </div>
                        )}
                        {Boolean(guide.is_verified) && (
                          <span className="hb-guide-card__badge">
                            <ShieldCheck size={13} strokeWidth={2} aria-hidden="true" />
                            Verified Guide
                          </span>
                        )}
                      </div>
                    </div>

                    {guide.bio && <p className="hb-guide-card__bio">{guide.bio}</p>}

                    <dl className="hb-guide-card__facts">
                      <div>
                        <dt className="hb-mono hb-guide-card__fact-label">Languages</dt>
                        <dd className="hb-guide-card__fact-value">
                          {guide.languages || 'Not specified'}
                        </dd>
                      </div>
                      <div>
                        <dt className="hb-mono hb-guide-card__fact-label">Experience</dt>
                        <dd className="hb-guide-card__fact-value">
                          {guide.experience_years ?? 0}{' '}
                          {Number(guide.experience_years) === 1 ? 'year' : 'years'}
                        </dd>
                      </div>
                    </dl>

                    {Array.isArray(guide.expertise) && guide.expertise.length > 0 && (
                      <div className="hb-guide-card__tags" aria-label="Specialties">
                        {guide.expertise.slice(0, 4).map((item, idx) => (
                          <span key={idx} className="hb-guide-card__tag">
                            {item.specialty}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="hb-guide-card__footer">
                      <span className="hb-guide-card__rate">
                        {rateText ? `${rateText} / day` : 'Rate unavailable'}
                      </span>
                      <Button variant="primary" to={`/guides/${guide.id}`}>
                        View Profile
                      </Button>
                    </div>
                  </article>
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
