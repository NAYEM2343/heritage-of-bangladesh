import { useState } from 'react';
import { Link } from 'react-router';
import './ArchiveIndex.css';

function RecordThumbnail({ src, alt }) {
  const [status, setStatus] = useState('probing');

  if (!src || status === 'error') return null;

  return (
    <img
      src={src}
      alt={alt}
      className={`hb-archive-index__thumb${status === 'loaded' ? ' hb-archive-index__thumb--ready' : ''}`}
      loading="lazy"
      onLoad={(e) => {
        if (e.currentTarget.naturalWidth > 0) {
          setStatus('loaded');
        } else {
          setStatus('error');
        }
      }}
      onError={() => setStatus('error')}
    />
  );
}

/**
 * Typographic table-of-contents index for published heritage records.
 * Renders one lead entry followed by numbered rows linking to /heritage/:id.
 */
export default function ArchiveIndex({ heritage, onRetry, onPageChange }) {
  const { status, records, pagination, error } = heritage;
  const total = pagination?.total;
  const limit = pagination?.limit ?? 100;
  const offset = pagination?.offset ?? 0;

  let body;

  if (status === 'loading') {
    body = (
      <p className="hb-archive-index__state" role="status">
        Loading archive entries…
      </p>
    );
  } else if (status === 'error') {
    body = (
      <div className="hb-archive-index__state" role="alert">
        <p>{error || 'Archive entries are currently unavailable.'}</p>
        <button type="button" className="hb-archive-index__retry" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  } else if (records.length === 0) {
    body = (
      <p className="hb-archive-index__state">
        No published heritage records are currently available.
      </p>
    );
  } else {
    const [lead, ...rest] = records;
    const isPaginated = total !== null && (offset > 0 || records.length < total);
    const hasPrev = offset > 0;
    const hasNext = total !== null && offset + records.length < total;

    body = (
      <>
        <article className="hb-archive-index__lead">
          <div className="hb-archive-index__folio hb-mono">
            {String(offset + 1).padStart(2, '0')}
          </div>
          <div className="hb-archive-index__lead-main">
            <div className="hb-archive-index__lead-text">
              {lead.districtName ? (
                <p className="hb-mono hb-archive-index__district">{lead.districtName}</p>
              ) : null}
              <h3 className="hb-archive-index__lead-title">
                <Link className="hb-archive-index__link" to={`/heritage/${lead.id}`}>
                  {lead.title}
                </Link>
              </h3>
              {lead.summary ? (
                <p className="hb-archive-index__summary">{lead.summary}</p>
              ) : null}
            </div>
            <RecordThumbnail src={lead.primaryImageUrl} alt={lead.title} />
          </div>
        </article>

        {rest.length > 0 ? (
          <ol className="hb-archive-index__list" start={offset + 2}>
            {rest.map((record, index) => (
              <li className="hb-archive-index__row" key={record.id}>
                <span className="hb-mono hb-archive-index__folio">
                  {String(offset + index + 2).padStart(2, '0')}
                </span>
                <div className="hb-archive-index__row-main">
                  <div className="hb-archive-index__row-heading">
                    <Link className="hb-archive-index__link hb-archive-index__row-title" to={`/heritage/${record.id}`}>
                      {record.title}
                    </Link>
                    {record.districtName ? (
                      <span className="hb-mono hb-archive-index__district">
                        {record.districtName}
                      </span>
                    ) : null}
                  </div>
                  {record.summary ? (
                    <p className="hb-archive-index__summary">{record.summary}</p>
                  ) : null}
                </div>
                <RecordThumbnail src={record.primaryImageUrl} alt={record.title} />
              </li>
            ))}
          </ol>
        ) : null}

        {isPaginated ? (
          <div className="hb-archive-index__pagination">
            <span className="hb-mono hb-archive-index__range">
              Showing {offset + 1}–{offset + records.length} of {total}
            </span>
            <div className="hb-archive-index__page-controls">
              <button
                type="button"
                className="hb-archive-index__page-btn"
                disabled={!hasPrev}
                onClick={() => onPageChange(Math.max(0, offset - limit))}
              >
                Previous
              </button>
              <button
                type="button"
                className="hb-archive-index__page-btn"
                disabled={!hasNext}
                onClick={() => onPageChange(offset + limit)}
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <section className="hb-archive-index" aria-labelledby="archive-index-heading">
      <div className="hb-archive-index__container">
        <header className="hb-archive-index__header">
          <h2 id="archive-index-heading" className="hb-h2 hb-archive-index__title">
            Archive Index
          </h2>
          <Link className="hb-archive-index__all hb-mono" to="/explore">
            Browse full archive
          </Link>
        </header>

        {body}
      </div>
    </section>
  );
}
