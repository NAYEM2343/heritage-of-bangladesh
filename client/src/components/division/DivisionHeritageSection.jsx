import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import DivisionSectionState from './DivisionSectionState.jsx';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './DivisionShared.css';
import './DivisionHeritageSection.css';

/**
 * Displays published heritage records for a division linking to /heritage/:id.
 */
export default function DivisionHeritageSection({
  divisionName,
  heritageState,
  onRetry,
}) {
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const { status, records, total, error } = heritageState;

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
        : records.length
      : null;

  return (
    <section
      className="hb-division-heritage"
      aria-labelledby="division-heritage-heading"
    >
      <div className="hb-division-container">
        <header className="hb-division-sec-head">
          <div className="hb-division-sec-head__copy">
            <p className="hb-eyebrow hb-division-sec-head__eyebrow">
              Published Archive Entries
            </p>
            <h2
              id="division-heritage-heading"
              className="hb-h2 hb-division-sec-head__title"
            >
              Heritage in {divisionName}
              {displayCount !== null ? ` (${displayCount})` : ''}
            </h2>
          </div>

          <Link to="/explore" className="hb-division-sec-head__action">
            <span>Browse Heritage Archive</span>
            <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </header>

        {status !== 'ready' || records.length === 0 ? (
          <DivisionSectionState
            status={status}
            error={error}
            loadingMessage={`Loading published heritage records for ${divisionName}…`}
            emptyMessage={`No published heritage records are currently listed for ${divisionName} Division.`}
            onRetry={onRetry}
          >
            {status === 'ready' ? (
              <Link to="/explore" className="hb-division-sec-head__action">
                <span>Browse all published heritage</span>
                <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            ) : null}
          </DivisionSectionState>
        ) : (
          <ul className="hb-division-heritage__list">
            {records.map((record) => {
              const meta = [
                record.districtName,
                record.categoryName,
                record.specialtyTag,
              ]
                .filter(Boolean)
                .join(' · ');
              const hasImage =
                Boolean(record.primaryImageUrl) &&
                !failedUrls.has(record.primaryImageUrl);

              return (
                <li key={record.id} className="hb-division-heritage__item">
                  <article
                    className={`hb-division-heritage__entry${
                      hasImage ? ' hb-division-heritage__entry--with-media' : ''
                    }`}
                  >
                    {hasImage ? (
                      <div className="hb-division-heritage__media">
                        <img
                          src={record.primaryImageUrl}
                          {...getResponsiveImageProps(record.primaryImageUrl, '(max-width: 640px) 100vw, 480px')}
                          alt={record.title}
                          className="hb-division-heritage__img"
                          loading="lazy"
                          decoding="async"
                          onLoad={(e) => {
                            if (e.currentTarget.naturalWidth === 0) {
                              markFailed(record.primaryImageUrl);
                            }
                          }}
                          onError={() => markFailed(record.primaryImageUrl)}
                        />
                      </div>
                    ) : null}

                    <div className="hb-division-heritage__body">
                      {meta ? (
                        <p className="hb-mono hb-division-heritage__meta">
                          {meta}
                        </p>
                      ) : null}
                      <h3 className="hb-h3 hb-division-heritage__title">
                        <Link
                          to={`/heritage/${record.id}`}
                          className="hb-division-heritage__link"
                        >
                          {record.title}
                        </Link>
                      </h3>
                      {record.summary ? (
                        <p className="hb-division-heritage__summary">
                          {record.summary}
                        </p>
                      ) : null}
                      <Link
                        to={`/heritage/${record.id}`}
                        className="hb-division-heritage__cta"
                      >
                        <span>View heritage record</span>
                        <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
