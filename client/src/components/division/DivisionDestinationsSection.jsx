import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import DivisionSectionState from './DivisionSectionState.jsx';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './DivisionShared.css';
import './DivisionDestinationsSection.css';

const INITIAL_LIMIT = 12;

/**
 * Displays published tourist destination cards for a division, linking each
 * card to /destinations/:slug and rendering genuine destination images when available.
 */
export default function DivisionDestinationsSection({
  divisionName,
  destinationsState,
  onRetry,
}) {
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const [expanded, setExpanded] = useState(false);

  const { status, items, total, error } = destinationsState;

  useEffect(() => {
    setExpanded(false);
  }, [divisionName]);

  const markFailed = (url) => {
    if (!url) return;
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  const displayCount =
    status === 'ready'
      ? typeof total === 'number'
        ? total
        : items.length
      : null;

  const visibleItems = expanded ? items : items.slice(0, INITIAL_LIMIT);
  const remainingCount = items.length - visibleItems.length;

  return (
    <section
      className="hb-division-destinations"
      aria-labelledby="division-destinations-heading"
    >
      <div className="hb-division-container">
        <header className="hb-division-sec-head">
          <div className="hb-division-sec-head__copy">
            <p className="hb-eyebrow hb-division-sec-head__eyebrow">
              Tourism Directory
            </p>
            <h2
              id="division-destinations-heading"
              className="hb-h2 hb-division-sec-head__title"
            >
              Destinations in {divisionName}
              {displayCount !== null ? ` (${displayCount})` : ''}
            </h2>
          </div>

          <Link to="/destinations" className="hb-division-sec-head__action">
            <span>Open Interactive Map</span>
            <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </header>

        {status !== 'ready' || items.length === 0 ? (
          <DivisionSectionState
            status={status}
            error={error}
            loadingMessage={`Loading published destinations in ${divisionName}…`}
            emptyMessage={`No published destinations are currently listed for ${divisionName} Division.`}
            onRetry={onRetry}
          />
        ) : (
          <>
            <div className="hb-division-destinations__grid">
              {visibleItems.map((dest) => {
                const targetUrl = dest.slug
                  ? `/destinations/${dest.slug}`
                  : '/destinations';
                const meta = [dest.districtName, dest.categoryName]
                  .filter(Boolean)
                  .join(' · ');
                const hasImage =
                  Boolean(dest.primaryImageUrl) &&
                  !failedUrls.has(dest.primaryImageUrl);

                return (
                  <article key={dest.id} className="hb-division-destinations__card">
                    {hasImage ? (
                      <Link
                        to={targetUrl}
                        className="hb-division-destinations__media-link"
                        aria-label={`View ${dest.name}`}
                      >
                        <img
                          src={dest.primaryImageUrl}
                          {...getResponsiveImageProps(
                            dest.primaryImageUrl,
                            '(max-width: 640px) 100vw, 480px'
                          )}
                          alt={
                            dest.districtName
                              ? `${dest.name}, ${dest.districtName}`
                              : dest.name
                          }
                          className="hb-division-destinations__img"
                          loading="lazy"
                          decoding="async"
                          onLoad={(e) => {
                            if (e.currentTarget.naturalWidth === 0) {
                              markFailed(dest.primaryImageUrl);
                            }
                          }}
                          onError={() => markFailed(dest.primaryImageUrl)}
                        />
                      </Link>
                    ) : null}

                    <div className="hb-division-destinations__body">
                      {meta ? (
                        <p className="hb-mono hb-division-destinations__meta">
                          {meta}
                        </p>
                      ) : null}

                      <h3 className="hb-h3 hb-division-destinations__title">
                        <Link
                          to={targetUrl}
                          className="hb-division-destinations__link"
                        >
                          {dest.name}
                        </Link>
                      </h3>

                      {dest.description ? (
                        <p className="hb-division-destinations__desc">
                          {dest.description}
                        </p>
                      ) : null}

                      <Link
                        to={targetUrl}
                        className="hb-division-destinations__cta"
                      >
                        <span>View destination</span>
                        <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {remainingCount > 0 ? (
              <div className="hb-division-destinations__more">
                <button
                  type="button"
                  className="hb-division-retry"
                  onClick={() => setExpanded(true)}
                >
                  Show all {items.length} destinations
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
