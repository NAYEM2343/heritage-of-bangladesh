import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, MapPin, X } from 'lucide-react';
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

/**
 * Shows the selected district's tourism destinations (synced with map pins)
 * and its published heritage records in clearly separated sections.
 */
export default function DistrictInfoPanel({
  district,
  divisions = [],
  selectedDivision = null,
  divisionDistricts = [],
  divisionDestinationsCount = null,
  divisionHeritageCount = null,
  onSelectDivision,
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

  let content;

  if (!district && selectedDivision) {
    const scopeParts = [
      `${divisionDistricts.length} ${divisionDistricts.length === 1 ? 'district' : 'districts'}`,
    ];
    if (typeof divisionDestinationsCount === 'number') {
      scopeParts.push(
        `${divisionDestinationsCount} ${
          divisionDestinationsCount === 1 ? 'destination' : 'destinations'
        }`
      );
    }
    if (typeof divisionHeritageCount === 'number') {
      scopeParts.push(
        `${divisionHeritageCount} ${
          divisionHeritageCount === 1 ? 'heritage record' : 'heritage records'
        }`
      );
    }

    content = (
      <>
        <div className="dest-panel__geo-bar">
          <span className="dest-panel__division dest-panel__division--inline">
            Division Filter
          </span>
          {onClearSelection ? (
            <button
              type="button"
              className="dest-panel__clear-btn"
              onClick={onClearSelection}
            >
              <X aria-hidden="true" size={14} />
              Clear selection
            </button>
          ) : null}
        </div>

        <h2 id="dest-panel-title" className="dest-panel__title">
          {selectedDivision.name} Division
        </h2>

        <p className="dest-panel__division-meta">{scopeParts.join(' · ')}</p>

        {selectedDivision.description ? (
          <p className="dest-panel__overview">{selectedDivision.description}</p>
        ) : (
          <p className="dest-panel__state">
            Select a district on the map or choose one below to inspect its destinations and heritage records.
          </p>
        )}

        {divisionDistricts.length > 0 ? (
          <section className="dest-panel__section" aria-label={`Districts in ${selectedDivision.name}`}>
            <h3 className="dest-panel__subtitle dest-panel__subtitle--spaced dest-panel__subtitle--brand">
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
      </>
    );
  } else if (!district) {
    content = (
      <>
        <p className="dest-panel__empty">
          Select a district on the map to see its details, heritage records, and destinations.
        </p>
        {divisions.length > 0 && onSelectDivision ? (
          <section className="dest-panel__section" aria-label="Browse by division">
            <h3 className="dest-panel__subtitle dest-panel__subtitle--spaced">
              Browse by division
            </h3>
            <ul className="dest-panel__district-list">
              {divisions.map((division) => (
                <li key={division.id}>
                  <button
                    type="button"
                    className="dest-panel__district-chip"
                    onClick={() => onSelectDivision(division)}
                  >
                    {division.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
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
        <p className="dest-panel__state">
          No published tourism destinations are available for this district yet.
        </p>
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
                <span className="dest-panel__dest-eyebrow">
                  {activeDestination?.categoryName || 'Selected destination'}
                </span>
                {onClearDestinationSelect ? (
                  <button
                    type="button"
                    className="dest-panel__clear-btn"
                    onClick={onClearDestinationSelect}
                  >
                    <X aria-hidden="true" size={14} />
                    Clear selection
                  </button>
                ) : null}
              </div>

              {destinationDetailState.status === 'error' && !activeDestination ? (
                <div className="dest-panel__state" role="alert">
                  <p>{destinationDetailState.error || 'Destination details could not be loaded.'}</p>
                  {onRetryDestinationDetail ? (
                    <button
                      type="button"
                      className="dest-panel__retry"
                      onClick={onRetryDestinationDetail}
                    >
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
                        <dt>Location type</dt>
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
                    {activeDestination.entryInfo ? (
                      <div className="dest-panel__meta-row">
                        <dt>Visitor info</dt>
                        <dd>{activeDestination.entryInfo}</dd>
                      </div>
                    ) : null}
                  </dl>
                  {activeDestination.slug ? (
                    <div className="dest-panel__selected-actions">
                      <Link
                        className="dest-panel__record-link dest-panel__dest-link"
                        to={`/destinations/${activeDestination.slug}`}
                      >
                        <span>View destination</span>
                        <span className="dest-sr-only">
                          {' '}
                          page for {activeDestination.name}
                        </span>
                        <ArrowRight aria-hidden="true" size={16} />
                      </Link>
                    </div>
                  ) : null}
                  {destinationDetailState.status === 'loading' ? (
                    <p className="dest-panel__loading-note" role="status">
                      Loading full destination details…
                    </p>
                  ) : null}
                  {destinationDetailState.status === 'error' ? (
                    <p className="dest-panel__loading-note" role="alert">
                      Showing summary data ({destinationDetailState.error})
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : null}

          <ul className="dest-panel__destinations">
            {destinationsList.map((dest) => {
              const isSelected = dest.id === selectedDestinationId;
              const coordLabel = formatCoordinate(dest.latitude, dest.longitude);
              const thumbUrl =
                dest.primaryImageUrl && !failedImages.has(dest.primaryImageUrl)
                  ? dest.primaryImageUrl
                  : null;
              const destinationUrl = dest.slug
                ? `/destinations/${dest.slug}`
                : null;

              return (
                <li
                  key={dest.id}
                  className={`dest-panel__destination${isSelected ? ' dest-panel__destination--selected' : ''}`}
                >
                  <div className="dest-panel__destination-row">
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        {...getResponsiveImageProps(thumbUrl, '160px')}
                        alt={dest.name}
                        className="dest-panel__dest-thumb"
                        loading="lazy"
                        decoding="async"
                        onError={() => markImageFailed(thumbUrl)}
                      />
                    ) : null}
                    <div className="dest-panel__destination-body">
                      {dest.categoryName ? (
                        <span className="dest-panel__dest-category">{dest.categoryName}</span>
                      ) : null}
                      <h4 className="dest-panel__record-title">
                        {destinationUrl ? (
                          <Link
                            className="dest-panel__dest-title-link"
                            to={destinationUrl}
                          >
                            {dest.name}
                          </Link>
                        ) : (
                          dest.name
                        )}
                      </h4>
                      {dest.description ? (
                        <p className="dest-panel__record-summary">{dest.description}</p>
                      ) : null}
                      <div className="dest-panel__dest-footer">
                        {coordLabel ? (
                          <span className="dest-panel__dest-coords">
                            <MapPin aria-hidden="true" size={13} />
                            {coordLabel}
                          </span>
                        ) : null}
                        <div className="dest-panel__dest-actions">
                          {destinationUrl ? (
                            <Link
                              className="dest-panel__record-link dest-panel__dest-link"
                              to={destinationUrl}
                            >
                              <span>View destination</span>
                              <span className="dest-sr-only">
                                {' '}
                                for {dest.name}
                              </span>
                              <ArrowRight aria-hidden="true" size={15} />
                            </Link>
                          ) : null}
                          {onSelectDestination ? (
                            <button
                              type="button"
                              className="dest-panel__pin-btn"
                              aria-pressed={isSelected}
                              onClick={() => onSelectDestination(dest)}
                            >
                              {isSelected ? 'Selected on map' : 'Inspect pin'}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      );
    }

    let heritage;
    if (heritageStatus === 'loading') {
      heritage = (
        <p className="dest-panel__state" role="status">
          Loading heritage records…
        </p>
      );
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
                View record
                <span className="dest-sr-only"> for {record.title}</span>
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      );
    }

    const destCountSuffix =
      destinationsState.status === 'ready' ? ` (${destinationsList.length})` : '';
    const heritageCountSuffix =
      heritageStatus === 'ready' ? ` (${records.length})` : '';

    content = (
      <>
        {(selectedDivision || onClearSelection) ? (
          <div className="dest-panel__geo-bar">
            {selectedDivision && onSelectDivision ? (
              <button
                type="button"
                className="dest-panel__division dest-panel__division--btn"
                onClick={() => onSelectDivision(selectedDivision)}
              >
                {selectedDivision.name} Division
              </button>
            ) : district.divisionName ? (
              <span className="dest-panel__division dest-panel__division--inline">
                {district.divisionName} Division
              </span>
            ) : <span />}

            {onClearSelection ? (
              <button
                type="button"
                className="dest-panel__clear-btn"
                onClick={onClearSelection}
              >
                <X aria-hidden="true" size={14} />
                Clear selection
              </button>
            ) : null}
          </div>
        ) : null}

        <h2 id="dest-panel-title" className="dest-panel__title">
          {district.name}
        </h2>
        {!selectedDivision && !onClearSelection && district.divisionName ? (
          <p className="dest-panel__division">{district.divisionName} Division</p>
        ) : null}
        {district.overview ? (
          <p className="dest-panel__overview">{district.overview}</p>
        ) : null}

        <section className="dest-panel__section" aria-label="Tourism destinations">
          <h3 className="dest-panel__subtitle dest-panel__subtitle--brand">
            Tourism destinations{destCountSuffix}
          </h3>
          {destinationsSection}
        </section>

        <section className="dest-panel__section" aria-label="Heritage records">
          <h3 className="dest-panel__subtitle dest-panel__subtitle--spaced">
            Heritage records{heritageCountSuffix}
          </h3>
          {heritage}
        </section>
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
      {content}
    </aside>
  );
}
