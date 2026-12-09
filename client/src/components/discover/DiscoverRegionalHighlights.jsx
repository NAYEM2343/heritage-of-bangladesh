import { useId, useState } from 'react';
import { Link } from 'react-router';
import DiscoverSectionState from './DiscoverSectionState.jsx';
import './DiscoverRegionalHighlights.css';

const toText = (value) => (typeof value === 'string' ? value.trim() : '');

function DivisionEntry({ division, NameTag }) {
  const [failedSrc, setFailedSrc] = useState(null);

  const name = toText(division.name);
  const meta = toText(division.meta);
  const description = toText(division.description);
  const image = toText(division.image);
  const href = toText(division.href);
  const isInternalRoute = href.startsWith('/');

  const showImage = image !== '' && failedSrc !== image;
  const alt = typeof division.imageAlt === 'string' ? division.imageAlt : name;

  return (
    <article className="hb-discover-regional-highlights__entry">
      <div className="hb-discover-regional-highlights__media">
        {showImage ? (
          <img
            className="hb-discover-regional-highlights__image"
            src={image}
            alt={alt}
            loading="lazy"
            decoding="async"
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth === 0) {
                setFailedSrc(image);
              }
            }}
            onError={() => setFailedSrc(image)}
          />
        ) : (
          <div
            className="hb-discover-regional-highlights__plate"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="hb-discover-regional-highlights__body">
        <NameTag className="hb-discover-regional-highlights__name">
          {isInternalRoute ? (
            <Link className="hb-discover-regional-highlights__link" to={href}>
              {name}
            </Link>
          ) : href ? (
            <a className="hb-discover-regional-highlights__link" href={href}>
              {name}
            </a>
          ) : (
            name
          )}
        </NameTag>

        {meta && (
          <p className="hb-mono hb-discover-regional-highlights__meta">
            <span
              className="hb-discover-regional-highlights__marker"
              aria-hidden="true"
            />
            <span>{meta}</span>
          </p>
        )}

        <p className="hb-discover-regional-highlights__description">
          {description || 'Regional editorial overview is not yet published.'}
        </p>
      </div>
    </article>
  );
}

/**
 * Editorial overview of regional divisions for the Discover page.
 */
export default function DiscoverRegionalHighlights({
  divisions = [],
  status = 'ready',
  error = null,
  onRetry,
  id = 'discover-regions',
  heading = 'Heritage across the regions',
  headingLevel = 2,
}) {
  const headingId = `hb-discover-regional-highlights-heading-${useId()}`;

  const items = Array.isArray(divisions)
    ? divisions.filter((division) => division && toText(division.name))
    : [];

  const level = Math.min(5, Math.max(2, Number(headingLevel) || 2));
  const Heading = `h${level}`;
  const NameTag = `h${level + 1}`;

  return (
    <section
      id={id}
      className="hb-discover-regional-highlights"
      aria-labelledby={headingId}
    >
      <div className="hb-discover-regional-highlights__inner">
        <header className="hb-discover-regional-highlights__header">
          <Heading
            id={headingId}
            className="hb-discover-regional-highlights__heading"
          >
            {heading}
          </Heading>
        </header>

        {status !== 'ready' || items.length === 0 ? (
          <DiscoverSectionState
            status={status === 'ready' ? 'empty' : status}
            error={error}
            loadingMessage="Loading administrative divisions…"
            emptyMessage="No administrative divisions are currently listed."
            onRetry={onRetry}
          />
        ) : (
          <ul className="hb-discover-regional-highlights__list" role="list">
            {items.map((division, index) => (
              <li
                className="hb-discover-regional-highlights__item"
                key={division.id ?? `${division.name}-${index}`}
              >
                <DivisionEntry division={division} NameTag={NameTag} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
