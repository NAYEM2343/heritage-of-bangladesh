import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import HomeStatusMessage from './HomeStatusMessage.jsx';
import { formatPlaceLabel } from './homeFormatters.js';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './HomeShared.css';
import './HeritageArchiveSection.css';

const formatIndexNumber = (index) => String(index).padStart(2, '0');

/**
 * Heritage Archive preview.
 * Displays published heritage records with real titles, locations, summaries,
 * and valid images (hiding missing/broken images cleanly), linking to /heritage/:id.
 */
export default function HeritageArchiveSection({
  heritage,
  onRetry,
  onPageChange,
}) {
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const { status, records, pagination, error } = heritage;
  const total = pagination?.total;
  const limit = pagination?.limit ?? 100;
  const offset = pagination?.offset ?? 0;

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
  if (status !== 'ready' || records.length === 0) {
    body = (
      <HomeStatusMessage
        status={status === 'ready' ? 'empty' : status}
        error={error}
        loadingMessage="Loading published heritage records…"
        emptyMessage="No published heritage records are currently available."
        onRetry={onRetry}
      />
    );
  } else {
    const lead = records[0];
    const rest = records.slice(1, 5);
    const hasLeadImage =
      Boolean(lead.primaryImageUrl) && !failedUrls.has(lead.primaryImageUrl);
    const leadPlace = formatPlaceLabel(lead.districtName, lead.divisionName);
    const leadMeta = [leadPlace, lead.categoryName, lead.specialtyTag]
      .filter(Boolean)
      .join(' · ');

    const hasPrev = offset > 0;
    const hasNext = total !== null ? offset + records.length < total : false;

    body = (
      <>
        <article
          className={`hb-archive-sec__lead${
            hasLeadImage ? ' hb-archive-sec__lead--with-media' : ''
          }`}
        >
          <div className="hb-archive-sec__lead-body">
            <p className="hb-mono hb-archive-sec__lead-meta">
              {formatIndexNumber(offset + 1)}
              {leadMeta ? ` · ${leadMeta}` : ''}
            </p>
            <h3 className="hb-h2 hb-archive-sec__lead-title">
              <Link to={`/heritage/${lead.id}`} className="hb-archive-sec__title-link">
                {lead.title}
              </Link>
            </h3>
            {lead.summary ? (
              <p className="hb-lead hb-prose hb-archive-sec__lead-summary">
                {lead.summary}
              </p>
            ) : null}
            <Link to={`/heritage/${lead.id}`} className="hb-archive-sec__entry-action">
              <span>Read archive entry</span>
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </div>

          {hasLeadImage ? (
            <div className="hb-archive-sec__lead-media">
              <img
                src={lead.primaryImageUrl}
                {...getResponsiveImageProps(lead.primaryImageUrl, '(max-width: 640px) 100vw, 480px')}
                alt={lead.title}
                className="hb-archive-sec__lead-img"
                loading="lazy"
                decoding="async"
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth === 0) {
                    markFailed(lead.primaryImageUrl);
                  }
                }}
                onError={() => markFailed(lead.primaryImageUrl)}
              />
            </div>
          ) : null}
        </article>

        {rest.length > 0 ? (
          <ol className="hb-archive-sec__list" start={offset + 2}>
            {rest.map((record, idx) => {
              const rowNumber = formatIndexNumber(offset + idx + 2);
              const place = formatPlaceLabel(
                record.districtName,
                record.divisionName
              );
              const meta = [place, record.categoryName].filter(Boolean).join(' · ');
              const hasThumb =
                Boolean(record.primaryImageUrl) &&
                !failedUrls.has(record.primaryImageUrl);

              return (
                <li key={record.id} className="hb-archive-sec__row">
                  <Link
                    to={`/heritage/${record.id}`}
                    className={`hb-archive-sec__row-link${
                      hasThumb ? ' hb-archive-sec__row-link--with-media' : ''
                    }`}
                  >
                    <span className="hb-mono hb-archive-sec__num">{rowNumber}</span>
                    <div className="hb-archive-sec__row-content">
                      <span className="hb-h3 hb-archive-sec__row-title">
                        {record.title}
                      </span>
                      {record.summary ? (
                        <p className="hb-archive-sec__row-summary">
                          {record.summary}
                        </p>
                      ) : null}
                      {meta ? (
                        <span className="hb-mono hb-archive-sec__row-meta">
                          {meta}
                        </span>
                      ) : null}
                    </div>
                    {hasThumb ? (
                      <div className="hb-archive-sec__thumb-wrap">
                        <img
                          src={record.primaryImageUrl}
                          {...getResponsiveImageProps(record.primaryImageUrl, '160px')}
                          alt={record.title}
                          className="hb-archive-sec__thumb"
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
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : null}

        {hasPrev || hasNext ? (
          <div className="hb-archive-sec__pager">
            <button
              type="button"
              className="hb-home-retry"
              disabled={!hasPrev}
              onClick={() => onPageChange(Math.max(0, offset - limit))}
            >
              Previous
            </button>
            <button
              type="button"
              className="hb-home-retry"
              disabled={!hasNext}
              onClick={() => onPageChange(offset + limit)}
            >
              Next
            </button>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <section
      className="hb-archive-sec"
      aria-labelledby="heritage-archive-heading"
    >
      <div className="hb-home-container">
        <header className="hb-home-section-head">
          <div className="hb-home-section-head__copy">
            <p className="hb-eyebrow hb-home-section-head__eyebrow">
              Curated Monograph Records
            </p>
            <h2
              id="heritage-archive-heading"
              className="hb-h1 hb-home-section-head__title"
            >
              Heritage Archive
            </h2>
            <p className="hb-home-section-head__lead">
              Documented architecture, craft lineages, culinary traditions, and
              historic sites from the national collection.
            </p>
          </div>

          <Link to="/explore" className="hb-home-link">
            <span>Explore full archive</span>
            <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </header>

        {body}
      </div>
    </section>
  );
}
