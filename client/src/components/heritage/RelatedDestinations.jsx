import { useId, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './RelatedDestinations.css';

/**
 * Displays explicitly linked published tourism destinations for a heritage record.
 * Omits the entire section when no linked destinations exist.
 */
export default function RelatedDestinations({ destinations }) {
  const headingId = `hb-related-destinations-${useId()}`;
  const [failedUrls, setFailedUrls] = useState(() => new Set());

  const items = Array.isArray(destinations)
    ? destinations.filter(
        (item) => item && typeof item.name === 'string' && item.name.trim() && item.slug
      )
    : [];

  if (items.length === 0) return null;

  const markFailed = (url) => {
    if (!url) return;
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  return (
    <section
      className="hb-related-destinations"
      aria-labelledby={headingId}
    >
      <header className="hb-related-destinations__header">
        <p className="hb-eyebrow hb-related-destinations__eyebrow">
          Mapped Sites
        </p>
        <h2 id={headingId} className="hb-h2 hb-related-destinations__title">
          Related Destinations
        </h2>
      </header>

      <ul className="hb-related-destinations__grid" role="list">
        {items.map((dest) => {
          const targetUrl = `/destinations/${dest.slug}`;
          const meta = [dest.district_name, dest.category_name]
            .map((v) => (typeof v === 'string' ? v.trim() : ''))
            .filter(Boolean)
            .join(' · ');
          const hasImage =
            Boolean(dest.primary_image_url) &&
            !failedUrls.has(dest.primary_image_url);

          return (
            <li
              key={dest.id ?? dest.slug}
              className="hb-related-destinations__item"
            >
              <article className="hb-related-destinations__card">
                {hasImage ? (
                  <Link
                    to={targetUrl}
                    className="hb-related-destinations__media-link"
                    aria-label={`View ${dest.name}`}
                  >
                    <img
                      src={dest.primary_image_url}
                      {...getResponsiveImageProps(
                        dest.primary_image_url,
                        '(max-width: 640px) 100vw, 480px'
                      )}
                      alt={
                        dest.district_name
                          ? `${dest.name}, ${dest.district_name}`
                          : dest.name
                      }
                      className="hb-related-destinations__img"
                      loading="lazy"
                      decoding="async"
                      onLoad={(e) => {
                        if (e.currentTarget.naturalWidth === 0) {
                          markFailed(dest.primary_image_url);
                        }
                      }}
                      onError={() => markFailed(dest.primary_image_url)}
                    />
                  </Link>
                ) : null}

                <div className="hb-related-destinations__body">
                  {meta ? (
                    <p className="hb-mono hb-related-destinations__meta">
                      {meta}
                    </p>
                  ) : null}

                  <h3 className="hb-h3 hb-related-destinations__name">
                    <Link
                      to={targetUrl}
                      className="hb-related-destinations__link"
                    >
                      {dest.name}
                    </Link>
                  </h3>

                  <Link
                    to={targetUrl}
                    className="hb-related-destinations__cta"
                  >
                    <span>View destination</span>
                    <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
