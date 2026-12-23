import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { ArrowRight, Compass, MapPin, X } from 'lucide-react';
import ArchivalCountUp from '../motion/ArchivalCountUp.jsx';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './DistrictInfoPanel.css';

function formatCoordinate(lat, lon) {
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return `${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E`;
}

function formatLocationType(type) {
  if (!type) return null;
  return type
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export default function DistrictInfoPanel({
  district,
  divisions = [],
  allDistricts = [],
  divisionCounts = null,
  featuredDestinations = [],
  totalDestinationsCount = 0,
  activeDistrictsCount = 0,
  selectedDivision = null,
  divisionDistricts = [],
  divisionDestinationsCount = null,
  divisionHeritageCount = null,
  onSelectDivision,
  onHoverDivision,
  onSelectDistrict,
  onClearSelection,
  records,
  heritageStatus,
  heritageError,
  onRetryHeritage,
  destinationsState = { status: 'idle', items: [], error: null },
  destinationDetailState = { status: 'idle', record: null, error: null },
  selectedDestinationId = null,
  onSelectDestination,
  onClearDestinationSelect,
  onRetryDestinations,
  onRetryDestinationDetail,
}) {
  const reduced = useReducedMotion();
  const [failedImages, setFailedImages] = useState(() => new Set());

  useEffect(() => {
    setFailedImages(new Set());
  }, [district?.id]);

  const markImageFailed = (url) => {
    if (!url) return;
    setFailedImages((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  const divisionSwitcher = divisions.length > 0 && onSelectDivision ? (
    <section className="dest-panel__section dest-panel__divisions-dock" aria-label="Browse by division">
      <h3 className="dest-panel__subtitle">Browse by Division</h3>
      <ul className="dest-panel__division-grid">
        {divisions.map((division) => {
          const isActive = selectedDivision?.id === division.id;
          const count = divisionCounts?.get(division.id) ?? null;
          return (
            <li key={division.id}>
              <button
                type="button"
                className={`dest-panel__div-pill${isActive ? ' is-active' : ''}`}
                onClick={() => onSelectDivision(division)}
                onMouseEnter={() => onHoverDivision?.(division.id)}
                onMouseLeave={() => onHoverDivision?.(null)}
                onFocus={() => onHoverDivision?.(division.id)}
                onBlur={() => onHoverDivision?.(null)}
              >
                <span className="dest-panel__div-name">{division.name}</span>
                {typeof count === 'number' ? (
                  <span className="dest-panel__div-count hb-mono">{count}</span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  ) : null;

  const panelKey = district ? `dist-${district.id}` : selectedDivision ? `div-${selectedDivision.id}` : 'atlas-home';

  let content;

  if (!district && selectedDivision) {
    const scopeParts = [
      `${divisionDistricts.length} ${divisionDistricts.length === 1 ? 'district' : 'districts'}`,
    ];
    if (typeof divisionDestinationsCount === 'number') {
      scopeParts.push(`${divisionDestinationsCount} destinations`);
    }
    if (typeof divisionHeritageCount === 'number') {
      scopeParts.push(`${divisionHeritageCount} heritage records`);
    }

    content = (
      <>
        <div className="dest-panel__geo-bar">
          <span className="dest-panel__badge hb-mono">Division Atlas</span>
          {onClearSelection ? (
            <button type="button" className="dest-panel__clear-btn" onClick={onClearSelection}>
              <X aria-hidden="true" size={14} />
              Clear selection
            </button>
          ) : null}
        </div>

        <h2 id="dest-panel-title" className="dest-panel__title">
          {selectedDivision.name} Division
        </h2>

        <p className="dest-panel__division-meta hb-mono">{scopeParts.join(' · ')}</p>

        {selectedDivision.description ? (
          <p className="dest-panel__overview">{selectedDivision.description}</p>
        ) : (
          <p className="dest-panel__overview">
            Select a district below or directly on the map to explore its verified destinations and archive records.
          </p>
        )}

        <div className="dest-panel__quick-links">
          <Link to={`/discover/${selectedDivision.slug}`} className="dest-panel__cta-link">
            <span>Open {selectedDivision.name} monograph</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {divisionDistricts.length > 0 ? (
          <section className="dest-panel__section" aria-label={`Districts in ${selectedDivision.name}`}>
            <h3 className="dest-panel__subtitle">
              Districts in {selectedDivision.name} ({divisionDistricts.length})
            </h3>
            <ul className="dest-panel__district-list">
              {divisionDistricts.map((dist) => (
                <li key={dist.id}>
                  <button
                    type="button"
                    className="dest-panel__district-chip"
                    onClick={() => onSelectDistrict?.(dist)}
                  >
                    {dist.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {divisionSwitcher}
      </>
    );
  } else if (!district) {
    content = (
      <>
        <div className="dest-panel__atlas-head">
          <div className="dest-panel__geo-bar">
            <span className="dest-panel__badge hb-mono">
              <Compass size={13} aria-hidden="true" />
              Interactive Cartography
            </span>
          </div>
          <h2 id="dest-panel-title" className="dest-panel__title">
            Explore Bangladesh Atlas
          </h2>
          <p className="dest-panel__overview">
            Hover across the 64 districts to inspect density and highlights, or click any region to open its destinations and heritage dossier.
          </p>
        </div>

        <div className="dest-panel__stats-strip" role="group" aria-label="Atlas totals">
          <div className="dest-panel__stat">
            <span className="dest-panel__stat-val">
              <ArchivalCountUp value={totalDestinationsCount} />
            </span>
            <span className="dest-panel__stat-label hb-mono">Destinations</span>
          </div>
          <div className="dest-panel__stat">
            <span className="dest-panel__stat-val">
              <ArchivalCountUp value={activeDistrictsCount} />
            </span>
            <span className="dest-panel__stat-label hb-mono">Active Districts</span>
          </div>
          <div className="dest-panel__stat">
            <span className="dest-panel__stat-val">
              <ArchivalCountUp value={divisions.length || 8} />
            </span>
            <span className="dest-panel__stat-label hb-mono">Divisions</span>
          </div>
        </div>

        {featuredDestinations.length > 0 ? (
          <section className="dest-panel__section" aria-label="Featured destinations">
            <h3 className="dest-panel__subtitle">Featured Destinations</h3>
            <div className="dest-panel__featured-grid">
              {featuredDestinations.slice(0, 4).map((dest) => {
                const imgUrl =
                  dest.primaryImageUrl && !failedImages.has(dest.primaryImageUrl)
                    ? dest.primaryImageUrl
                    : null;
                return (
                  <Link
                    key={dest.id}
                    to={dest.slug ? `/destinations/${dest.slug}` : '/destinations'}
                    className="dest-panel__feat-card"
                  >
                    {imgUrl ? (
                      <div className="dest-panel__feat-media">
                        <img
                          src={imgUrl}
                          {...getResponsiveImageProps(imgUrl, '(max-width: 768px) 100vw, 280px')}
                          alt={dest.name}
                          className="dest-panel__feat-img"
                          loading="lazy"
                          decoding="async"
                          onError={() => markImageFailed(imgUrl)}
                        />
                      </div>
                    ) : null}
                    <div className="dest-panel__feat-body">
                      {dest.categoryName ? (
                        <span className="dest-panel__dest-category hb-mono">{dest.categoryName}</span>
                      ) : null}
                      <h4 className="dest-panel__feat-title">{dest.name}</h4>
                      <span className="dest-panel__feat-place hb-mono">
                        {[dest.districtName, dest.divisionName].filter(Boolean).join(', ')}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        {divisionSwitcher}
      </>
    );
  } else {
    const destinationsList = destinationsState.items || [];
    const listPreview =
      selectedDestinationId !== null && selectedDestinationId !== undefined
        ? destinationsList.find((item) => item.id === selectedDestinationId) ?? null
        : null;
    const activeDestination =
      destinationDetailState.record?.id === selectedDestinationId
        ? destinationDetailState.record
        : listPreview;

    const firstWithCoords = destinationsList.find(
      (d) => typeof d.latitude === 'number' && typeof d.longitude === 'number'
    );
    const districtCoord = firstWithCoords
      ? formatCoordinate(firstWithCoords.latitude, firstWithCoords.longitude)
      : null;

    const nearbyDistricts = allDistricts
      .filter((d) => d.divisionId === district.divisionId && d.id !== district.id)
      .slice(0, 6);

    let destinationsSection;
    if (destinationsState.status === 'loading') {
      destinationsSection = (
        <p className="dest-panel__state" role="status">
          Loading tourism destinations…
        </p>
      );
    } else if (destinationsState.status === 'error') {
      destinationsSection = (
        <div className="dest-panel__state" role="alert">
          <p>{destinationsState.error || 'Tourism destinations could not be loaded.'}</p>
          {onRetryDestinations ? (
            <button type="button" className="dest-panel__retry" onClick={onRetryDestinations}>
              Try again
            </button>
          ) : null}
        </div>
      );
    } else if (destinationsList.length === 0) {
      destinationsSection = (
        <div className="dest-panel__empty-card">
          <p className="dest-panel__state">
            No published destinations are listed for {district.name} yet.
          </p>
          {nearbyDistricts.length > 0 ? (
            <>
              <span className="dest-panel__nearby-label hb-mono">
                Explore nearby in {district.divisionName || selectedDivision?.name}
              </span>
              <ul className="dest-panel__district-list">
                {nearbyDistricts.map((dist) => (
                  <li key={dist.id}>
                    <button
                      type="button"
                      className="dest-panel__district-chip"
                      onClick={() => onSelectDistrict?.(dist)}
                    >
                      {dist.name}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      );
    } else {
      const selectedCoord = activeDestination
        ? formatCoordinate(activeDestination.latitude, activeDestination.longitude)
        : null;
      const selectedImage =
        activeDestination?.primaryImageUrl && !failedImages.has(activeDestination.primaryImageUrl)
          ? activeDestination.primaryImageUrl
          : null;
      const primaryLocation = activeDestination?.locations?.[0] ?? null;
      const locationTypeLabel = formatLocationType(primaryLocation?.locationType);

      destinationsSection = (
        <>
          {selectedDestinationId !== null && selectedDestinationId !== undefined ? (
            <div className="dest-panel__selected-dest" aria-live="polite">
              <div className="dest-panel__selected-head">
                <span className="dest-panel__badge hb-mono">
                  {activeDestination?.categoryName || 'Selected destination'}
                </span>
                {onClearDestinationSelect ? (
                  <button
                    type="button"
                    className="dest-panel__clear-btn"
                    onClick={onClearDestinationSelect}
                  >
                    <X aria-hidden="true" size={14} />
                    Close pin
                  </button>
                ) : null}
              </div>

              {destinationDetailState.status === 'error' && !activeDestination ? (
                <div className="dest-panel__state" role="alert">
                  <p>{destinationDetailState.error || 'Destination details could not be loaded.'}</p>
                  {onRetryDestinationDetail ? (
                    <button type="button" className="dest-panel__retry" onClick={onRetryDestinationDetail}>
                      Try again
                    </button>
                  ) : null}
                </div>
              ) : activeDestination ? (
                <>
                  <h4 className="dest-panel__selected-title">{activeDestination.name}</h4>
                  {selectedImage ? (
                    <div className="dest-panel__dest-media">
                      <img
                        src={selectedImage}
                        alt={activeDestination.name}
                        className="dest-panel__dest-img"
                        loading="lazy"
                        onError={() => markImageFailed(selectedImage)}
                      />
                    </div>
                  ) : null}
                  {activeDestination.description ? (
                    <p className="dest-panel__dest-desc">{activeDestination.description}</p>
                  ) : null}
                  <dl className="dest-panel__dest-meta">
                    {locationTypeLabel ? (
                      <div className="dest-panel__meta-row">
                        <dt>Type</dt>
                        <dd>{locationTypeLabel}</dd>
                      </div>
                    ) : null}
                    {selectedCoord ? (
                      <div className="dest-panel__meta-row">
                        <dt>Coordinates</dt>
                        <dd>{selectedCoord}</dd>
                      </div>
                    ) : null}
                    {activeDestination.bestSeason ? (
                      <div className="dest-panel__meta-row">
                        <dt>Best season</dt>
                        <dd>{activeDestination.bestSeason}</dd>
                      </div>
                    ) : null}
                  </dl>
                  {activeDestination.slug ? (
                    <Link
                      className="dest-panel__cta-link"
                      to={`/destinations/${activeDestination.slug}`}
                    >
                      <span>Explore {activeDestination.name}</span>
                      <ArrowRight aria-hidden="true" size={15} />
                    </Link>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : null}

          <div className="dest-panel__cards-grid">
            {destinationsList.map((dest) => {
              const isSelected = dest.id === selectedDestinationId;
              const thumbUrl =
                dest.primaryImageUrl && !failedImages.has(dest.primaryImageUrl)
                  ? dest.primaryImageUrl
                  : null;
              const destinationUrl = dest.slug ? `/destinations/${dest.slug}` : null;

              return (
                <article
                  key={dest.id}
                  className={`dest-panel__card${isSelected ? ' is-selected' : ''}`}
                >
                  {thumbUrl ? (
                    <Link
                      to={destinationUrl || '/destinations'}
                      className="dest-panel__card-media"
                      aria-label={dest.name}
                    >
                      <img
                        src={thumbUrl}
                        {...getResponsiveImageProps(thumbUrl, '(max-width: 768px) 100vw, 340px')}
                        alt={dest.name}
                        className="dest-panel__card-img"
                        loading="lazy"
                        decoding="async"
                        onError={() => markImageFailed(thumbUrl)}
                      />
                    </Link>
                  ) : null}
                  <div className="dest-panel__card-body">
                    {dest.categoryName ? (
                      <span className="dest-panel__dest-category hb-mono">{dest.categoryName}</span>
                    ) : null}
                    <h4 className="dest-panel__card-title">
                      {destinationUrl ? (
                        <Link to={destinationUrl} className="dest-panel__dest-title-link">
                          {dest.name}
                        </Link>
                      ) : (
                        dest.name
                      )}
                    </h4>
                    {dest.description ? (
                      <p className="dest-panel__record-summary">{dest.description}</p>
                    ) : null}
                    <div className="dest-panel__card-actions">
                      {destinationUrl ? (
                        <Link to={destinationUrl} className="dest-panel__record-link">
                          <span>Explore</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      ) : null}
                      {onSelectDestination ? (
                        <button
                          type="button"
                          className="dest-panel__pin-btn"
                          aria-pressed={isSelected}
                          onClick={() => onSelectDestination(dest)}
                        >
                          <MapPin size={12} aria-hidden="true" />
                          <span>{isSelected ? 'Pinned' : 'Pin'}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      );
    }

    let heritage;
    if (heritageStatus === 'loading') {
      heritage = <p className="dest-panel__state" role="status">Loading heritage records…</p>;
    } else if (heritageStatus === 'error') {
      heritage = (
        <div className="dest-panel__state" role="alert">
          <p>{heritageError || 'Heritage records could not be loaded.'}</p>
          <button type="button" className="dest-panel__retry" onClick={onRetryHeritage}>
            Try again
          </button>
        </div>
      );
    } else if (records.length === 0) {
      heritage = (
        <p className="dest-panel__state">
          No published heritage records are available for this district yet.
        </p>
      );
    } else {
      heritage = (
        <ul className="dest-panel__records">
          {records.map((record) => (
            <li key={record.id} className="dest-panel__record">
              <h4 className="dest-panel__record-title">{record.title}</h4>
              {record.summary ? (
                <p className="dest-panel__record-summary">{record.summary}</p>
              ) : null}
              <Link className="dest-panel__record-link" to={`/heritage/${record.id}`}>
                <span>View record</span>
                <ArrowRight aria-hidden="true" size={14} />
              </Link>
            </li>
          ))}
        </ul>
      );
    }

    content = (
      <>
        <div className="dest-panel__geo-bar">
          {selectedDivision && onSelectDivision ? (
            <button
              type="button"
              className="dest-panel__badge dest-panel__badge--btn hb-mono"
              onClick={() => onSelectDivision(selectedDivision)}
            >
              {selectedDivision.name} Division
            </button>
          ) : district.divisionName ? (
            <span className="dest-panel__badge hb-mono">{district.divisionName} Division</span>
          ) : <span />}

          {onClearSelection ? (
            <button type="button" className="dest-panel__clear-btn" onClick={onClearSelection}>
              <X aria-hidden="true" size={14} />
              All Bangladesh
            </button>
          ) : null}
        </div>

        <h2 id="dest-panel-title" className="dest-panel__title">
          {district.name}
        </h2>

        <div className="dest-panel__stat-pills">
          <span className="dest-panel__stat-pill hb-mono">
            {destinationsList.length} destinations
          </span>
          <span className="dest-panel__stat-pill hb-mono">
            {records.length} heritage records
          </span>
          {districtCoord ? (
            <span className="dest-panel__stat-pill hb-mono">
              <MapPin size={12} aria-hidden="true" />
              {districtCoord}
            </span>
          ) : null}
          {selectedDivision ? (
            <Link
              to={`/explore?division=${selectedDivision.id}`}
              className="dest-panel__stat-pill dest-panel__stat-pill--link hb-mono"
            >
              Explore division →
            </Link>
          ) : null}
        </div>

        {district.overview ? <p className="dest-panel__overview">{district.overview}</p> : null}

        <section className="dest-panel__section" aria-label="Tourism destinations">
          <h3 className="dest-panel__subtitle">
            Destinations ({destinationsList.length})
          </h3>
          {destinationsSection}
        </section>

        <section className="dest-panel__section" aria-label="Heritage records">
          <h3 className="dest-panel__subtitle">
            Heritage Records ({records.length})
          </h3>
          {heritage}
        </section>

        {divisionSwitcher}
      </>
    );
  }

  return (
    <aside
      id="destination-district-panel"
      className="dest-panel"
      aria-label="Selected district information"
      aria-live="polite"
    >
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={panelKey}
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: reduced ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          {content}
        </m.div>
      </AnimatePresence>
    </aside>
  );
}
