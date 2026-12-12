import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import HomeStatusMessage from './HomeStatusMessage.jsx';
import { formatPlaceLabel } from './homeFormatters.js';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './HomeShared.css';
import './DestinationsSection.css';

/**
 * Destinations preview.
 * Highlights genuine published tourist destinations with real local photography
 * and direct navigation to /destinations.
 */
export default function DestinationsSection({
  destinationsState,
  excludedId,
  onRetry,
}) {
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const { status, items, total, error } = destinationsState;

  const markFailed = (url) => {
    if (!url) return;
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  let body;
  if (status !== 'ready' || items.length === 0) {
    body = (
      <HomeStatusMessage
        status={status === 'ready' ? 'empty' : status}
        error={error}
        loadingMessage="Loading published destinations…"
        emptyMessage="No published destinations are currently available."
        onRetry={onRetry}
      />
    );
  } else {
    const candidates = items.filter((item) => item.id !== excludedId);
    const previewItems = (candidates.length > 0 ? candidates : items).slice(0, 4);

    body = (
      <div className="hb-dest-sec__grid">
        {previewItems.map((dest) => {
          const targetUrl = dest.slug
            ? `/destinations/${dest.slug}`
            : '/destinations';
          const place = formatPlaceLabel(dest.districtName, dest.divisionName);
          const meta = [place, dest.categoryName].filter(Boolean).join(' · ');
          const hasImage =
            Boolean(dest.primaryImageUrl) && !failedUrls.has(dest.primaryImageUrl);

          return (
            <article key={dest.id} className="hb-dest-sec__item">
              {hasImage ? (
                <Link
                  to={targetUrl}
                  className="hb-dest-sec__media-link"
                  aria-label={`View ${dest.name}`}
                >
                  <img
                    src={dest.primaryImageUrl}
                    {...getResponsiveImageProps(
                      dest.primaryImageUrl,
                      '(max-width: 640px) 100vw, 480px'
                    )}
                    alt={place ? `${dest.name}, ${place}` : dest.name}
                    className="hb-dest-sec__img"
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

              <div className="hb-dest-sec__body">
                {meta ? (
                  <p className="hb-mono hb-dest-sec__meta">{meta}</p>
                ) : null}
                <h3 className="hb-h3 hb-dest-sec__name">
                  <Link to={targetUrl} className="hb-dest-sec__title-link">
                    {dest.name}
                  </Link>
                </h3>
                {dest.description ? (
                  <p className="hb-dest-sec__desc">{dest.description}</p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  const actionLabel =
    typeof total === 'number' && total > 0
      ? `Browse all ${total} destinations`
      : 'Browse all destinations';

  return (
    <section
      className="hb-dest-sec"
      aria-labelledby="destinations-section-heading"
    >
      <div className="hb-home-container">
        <header className="hb-home-section-head">
          <div className="hb-home-section-head__copy">
            <p className="hb-eyebrow hb-home-section-head__eyebrow">
              Field Directory
            </p>
            <h2
              id="destinations-section-heading"
              className="hb-h1 hb-home-section-head__title"
            >
              Destinations
            </h2>
            <p className="hb-home-section-head__lead">
              Published mosques, forts, temples, natural sanctuaries, and
              cultural sites indexed across Bangladesh.
            </p>
          </div>

          <Link to="/destinations" className="hb-home-link">
            <span>{actionLabel}</span>
            <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </header>

        {body}
      </div>
    </section>
  );
}
