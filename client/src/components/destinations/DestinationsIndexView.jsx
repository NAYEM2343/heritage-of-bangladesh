import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, MapPin, Search, X } from 'lucide-react';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './DestinationsIndexView.css';

function formatPlace(districtName, divisionName) {
  const parts = [districtName, divisionName]
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean);
  if (parts.length === 2 && parts[0].toLowerCase() === parts[1].toLowerCase()) {
    return parts[0];
  }
  return parts.join(', ');
}

function getCategoryKey(dest) {
  return dest.categorySlug || (dest.categoryId != null ? String(dest.categoryId) : dest.categoryName || '');
}

/**
 * Typographic-first destination directory sharing the complete 189-record
 * dataset and URL geographic state with the Map view.
 */
export default function DestinationsIndexView({
  destinations,
  divisions,
  districts,
  coreStatus,
  coreError,
  selectedDivision,
  selectedDistrict,
  onSelectDivision,
  onSelectDistrict,
  onClearGeo,
  onOpenOnMap,
  onRetryCore,
  onRetryDestinations,
  externalSearchQuery,
  onExternalSearchChange,
}) {
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const searchQuery =
    typeof externalSearchQuery === 'string' ? externalSearchQuery : localSearchQuery;
  const setSearchQuery =
    typeof onExternalSearchChange === 'function' ? onExternalSearchChange : setLocalSearchQuery;
  const [selectedCategoryKey, setSelectedCategoryKey] = useState('all');
  const [failedImages, setFailedImages] = useState(() => new Set());

  const markImageFailed = (url) => {
    if (!url) return;
    setFailedImages((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  const availableDistrictOptions = useMemo(() => {
    const list = selectedDivision
      ? districts.filter((d) => d.divisionId === selectedDivision.id)
      : districts;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [districts, selectedDivision]);

  // Step 1: Apply active URL geographic filters (division / district).
  const geoFilteredItems = useMemo(() => {
    if (destinations.status !== 'ready') return [];
    return destinations.items.filter((dest) => {
      if (selectedDistrict) {
        return dest.districtId === selectedDistrict.id;
      }
      if (selectedDivision) {
        return dest.divisionId === selectedDivision.id;
      }
      return true;
    });
  }, [destinations.status, destinations.items, selectedDivision, selectedDistrict]);

  // Derive category filter options strictly from loaded destination records.
  const categories = useMemo(() => {
    if (destinations.status !== 'ready') return [];

    const allCategoryNames = new Map();
    for (const dest of destinations.items) {
      const key = getCategoryKey(dest);
      if (!key || !dest.categoryName) continue;
      if (!allCategoryNames.has(key)) {
        allCategoryNames.set(key, { key, name: dest.categoryName, count: 0 });
      }
    }

    for (const dest of geoFilteredItems) {
      const key = getCategoryKey(dest);
      const entry = allCategoryNames.get(key);
      if (entry) {
        entry.count += 1;
      }
    }

    return [...allCategoryNames.values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [destinations.status, destinations.items, geoFilteredItems]);

  // Step 2: Apply Index-local search and category filter.
  const filteredItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return geoFilteredItems.filter((dest) => {
      if (
        selectedCategoryKey !== 'all' &&
        getCategoryKey(dest) !== selectedCategoryKey
      ) {
        return false;
      }

      if (normalizedQuery) {
        const haystack = [
          dest.name,
          dest.districtName,
          dest.divisionName,
          dest.categoryName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }

      return true;
    });
  }, [geoFilteredItems, selectedCategoryKey, searchQuery]);

  const hasLocalFilters =
    searchQuery.trim() !== '' || selectedCategoryKey !== 'all';
  const hasGeoFilters = Boolean(selectedDivision || selectedDistrict);

  const resetLocalFilters = () => {
    setSearchQuery('');
    setSelectedCategoryKey('all');
  };

  if (destinations.status === 'loading' || destinations.status === 'idle') {
    return (
      <section className="dest-index" aria-label="Destinations directory">
        <div className="dest-index__container">
          <div className="dest-index__state" role="status" aria-live="polite">
            <p className="dest-index__state-title">
              Loading destinations directory…
            </p>
            <p className="dest-index__state-copy">
              Retrieving all published tourism destinations across Bangladesh.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (destinations.status === 'error') {
    return (
      <section className="dest-index" aria-label="Destinations directory">
        <div className="dest-index__container">
          <div className="dest-index__state" role="alert">
            <p className="dest-index__state-title">
              Destinations could not be loaded
            </p>
            <p className="dest-index__state-copy">
              {destinations.error ||
                'The complete destination directory is currently unavailable.'}
            </p>
            {onRetryDestinations ? (
              <button
                type="button"
                className="dest-index__btn"
                onClick={onRetryDestinations}
              >
                Try again
              </button>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  const totalCount = destinations.items.length;

  return (
    <section className="dest-index" aria-labelledby="dest-index-heading">
      <div className="dest-index__container">
        <header className="dest-index__header">
          <div>
            <p className="hb-eyebrow dest-index__eyebrow">
              Destination Directory
            </p>
            <h2 id="dest-index-heading" className="hb-h2 dest-index__title">
              Index of Published Destinations
            </h2>
          </div>

          <p className="hb-mono dest-index__count" role="status" aria-live="polite">
            Showing {filteredItems.length} of {totalCount}{' '}
            {totalCount === 1 ? 'destination' : 'destinations'}
          </p>
        </header>

        <div className="dest-index__controls" role="region" aria-label="Filter destinations">
          <div className="dest-index__control-row">
            <div className="dest-index__search-wrap">
              <label htmlFor="dest-index-search" className="dest-index__label">
                Search directory
              </label>
              <div className="dest-index__search-box">
                <Search
                  size={17}
                  strokeWidth={1.7}
                  className="dest-index__search-icon"
                  aria-hidden="true"
                />
                <input
                  id="dest-index-search"
                  type="search"
                  className="dest-index__search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by destination, district, division, or category"
                  autoComplete="off"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    className="dest-index__search-clear"
                    aria-label="Clear search query"
                    onClick={() => setSearchQuery('')}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="dest-index__select-wrap">
              <label htmlFor="dest-index-division" className="dest-index__label">
                Division
              </label>
              <select
                id="dest-index-division"
                className="dest-index__select"
                disabled={coreStatus !== 'ready'}
                value={selectedDivision?.slug ?? 'all'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'all') {
                    onClearGeo();
                  } else {
                    const matched = divisions.find((d) => d.slug === val);
                    if (matched) onSelectDivision(matched);
                  }
                }}
              >
                <option value="all">All divisions</option>
                {divisions.map((div) => (
                  <option key={div.id} value={div.slug}>
                    {div.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="dest-index__select-wrap">
              <label htmlFor="dest-index-district" className="dest-index__label">
                District
              </label>
              <select
                id="dest-index-district"
                className="dest-index__select"
                disabled={coreStatus !== 'ready'}
                value={selectedDistrict?.slug ?? 'all'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'all') {
                    if (selectedDivision) {
                      onSelectDivision(selectedDivision);
                    } else {
                      onClearGeo();
                    }
                  } else {
                    const matched = districts.find((d) => d.slug === val);
                    if (matched) onSelectDistrict(matched);
                  }
                }}
              >
                <option value="all">
                  {selectedDivision
                    ? `All districts in ${selectedDivision.name}`
                    : 'All districts'}
                </option>
                {availableDistrictOptions.map((dist) => (
                  <option key={dist.id} value={dist.slug}>
                    {dist.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {coreStatus === 'error' ? (
            <div className="dest-index__geo-error" role="alert">
              <span>{coreError || 'Division and district filters could not be loaded.'}</span>
              {onRetryCore ? (
                <button
                  type="button"
                  className="dest-index__reset-btn"
                  onClick={onRetryCore}
                >
                  Retry geographic filters
                </button>
              ) : null}
            </div>
          ) : null}

          {categories.length > 0 ? (
            <div className="dest-index__categories-row">
              <div
                className="dest-index__categories"
                role="group"
                aria-label="Filter by destination category"
              >
                <button
                  type="button"
                  className="dest-index__cat-btn"
                  aria-pressed={selectedCategoryKey === 'all'}
                  onClick={() => setSelectedCategoryKey('all')}
                >
                  All categories ({geoFilteredItems.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    className="dest-index__cat-btn"
                    aria-pressed={selectedCategoryKey === cat.key}
                    onClick={() => setSelectedCategoryKey(cat.key)}
                  >
                    {cat.name} ({cat.count})
                  </button>
                ))}
              </div>

              {hasLocalFilters ? (
                <button
                  type="button"
                  className="dest-index__reset-btn"
                  onClick={resetLocalFilters}
                >
                  Reset search &amp; category
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {filteredItems.length === 0 ? (
          <div className="dest-index__empty" role="status">
            <p className="dest-index__state-title">
              No destinations found
            </p>
            <p className="dest-index__state-copy">
              {selectedDistrict && !hasLocalFilters
                ? `No published tourism destinations are currently listed for ${selectedDistrict.name} District.`
                : 'No destinations match the selected search and filters.'}
            </p>
            <div className="dest-index__empty-actions">
              {hasLocalFilters ? (
                <button
                  type="button"
                  className="dest-index__btn"
                  onClick={resetLocalFilters}
                >
                  Reset search &amp; category
                </button>
              ) : null}
              {hasGeoFilters ? (
                <button
                  type="button"
                  className="dest-index__btn dest-index__btn--secondary"
                  onClick={onClearGeo}
                >
                  Clear geographic filter
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <ul className="dest-index__list" role="list">
            {filteredItems.map((dest, idx) => {
              const targetUrl = dest.slug
                ? `/destinations/${dest.slug}`
                : '/destinations';
              const place = formatPlace(dest.districtName, dest.divisionName);
              const meta = [place, dest.categoryName].filter(Boolean).join(' · ');
              const hasImage =
                Boolean(dest.primaryImageUrl) &&
                !failedImages.has(dest.primaryImageUrl);

              return (
                <li key={dest.id} className="dest-index__row">
                  <div className="dest-index__entry dest-index__entry--with-media">
                    <span className="hb-mono dest-index__num" aria-hidden="true">
                      {String(idx + 1).padStart(3, '0')}
                    </span>

                    <div className="dest-index__body">
                      {meta ? (
                        <p className="hb-mono dest-index__meta">{meta}</p>
                      ) : null}

                      <h3 className="hb-h3 dest-index__name">
                        <Link to={targetUrl} className="dest-index__name-link">
                          {dest.name}
                        </Link>
                      </h3>

                      {dest.description ? (
                        <p className="dest-index__desc">{dest.description}</p>
                      ) : null}

                      {dest.bestSeason ? (
                        <p className="hb-mono dest-index__season">
                          Best season: {dest.bestSeason}
                        </p>
                      ) : null}

                      <div className="dest-index__actions">
                        <Link to={targetUrl} className="dest-index__detail-link">
                          <span>View destination</span>
                          <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" />
                        </Link>

                        {dest.districtId && onOpenOnMap ? (
                          <button
                            type="button"
                            className="dest-index__map-btn"
                            onClick={() =>
                              onOpenOnMap({
                                id: dest.districtId,
                                slug: dest.districtSlug,
                              })
                            }
                          >
                            <MapPin size={14} strokeWidth={1.6} aria-hidden="true" />
                            <span>View on map</span>
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {hasImage ? (
                      <Link
                        to={targetUrl}
                        className="dest-index__thumb-link"
                        aria-label={`View ${dest.name}`}
                      >
                        <img
                          src={dest.primaryImageUrl}
                          {...getResponsiveImageProps(dest.primaryImageUrl, '160px')}
                          alt={place ? `${dest.name}, ${place}` : dest.name}
                          className="dest-index__thumb"
                          loading="lazy"
                          decoding="async"
                          onLoad={(e) => {
                            if (e.currentTarget.naturalWidth === 0) {
                              markImageFailed(dest.primaryImageUrl);
                            }
                          }}
                          onError={() => markImageFailed(dest.primaryImageUrl)}
                        />
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
