import { useId, useState } from 'react';
import { Link } from 'react-router';
import DiscoverSectionState from './DiscoverSectionState.jsx';
import './DiscoverHeritageCategories.css';

const toText = (value) => (typeof value === 'string' ? value.trim() : '');

function CategoryEntry({ category, TitleTag }) {
  const [failedSrc, setFailedSrc] = useState(null);

  const title = toText(category.title);
  const meta = toText(category.meta);
  const description = toText(category.description);
  const image = toText(category.image);
  const href = toText(category.href);
  const linked = href !== '';
  const isInternalRoute = href.startsWith('/');

  const showImage = image !== '' && failedSrc !== image;
  const alt = typeof category.imageAlt === 'string' ? category.imageAlt : title;

  return (
    <article
      className={`hb-discover-heritage-categories__entry${
        linked ? ' hb-discover-heritage-categories__entry--linked' : ''
      }`}
    >
      {showImage && (
        <div className="hb-discover-heritage-categories__media">
          <img
            className="hb-discover-heritage-categories__image"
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
        </div>
      )}

      <span
        className="hb-discover-heritage-categories__marker"
        aria-hidden="true"
      />

      {meta && (
        <p className="hb-mono hb-discover-heritage-categories__meta">{meta}</p>
      )}

      <TitleTag className="hb-discover-heritage-categories__title">
        {isInternalRoute ? (
          <Link className="hb-discover-heritage-categories__link" to={href}>
            {title}
          </Link>
        ) : linked ? (
          <a className="hb-discover-heritage-categories__link" href={href}>
            {title}
          </a>
        ) : (
          title
        )}
      </TitleTag>

      {description && (
        <p className="hb-discover-heritage-categories__description">
          {description}
        </p>
      )}
    </article>
  );
}

/**
 * Editorial collection of heritage categories for the Discover page.
 */
export default function DiscoverHeritageCategories({
  categories = [],
  status = 'ready',
  error = null,
  onRetry,
  heading = 'Categories of heritage',
  headingLevel = 2,
}) {
  const headingId = `hb-discover-heritage-categories-heading-${useId()}`;

  const items = Array.isArray(categories)
    ? categories.filter((category) => category && toText(category.title))
    : [];

  const level = Math.min(5, Math.max(2, Number(headingLevel) || 2));
  const Heading = `h${level}`;
  const TitleTag = `h${level + 1}`;

  return (
    <section
      className="hb-discover-heritage-categories"
      aria-labelledby={headingId}
    >
      <div className="hb-discover-heritage-categories__inner">
        <header className="hb-discover-heritage-categories__header">
          <Heading
            id={headingId}
            className="hb-discover-heritage-categories__heading"
          >
            {heading}
          </Heading>
        </header>

        {status !== 'ready' || items.length === 0 ? (
          <DiscoverSectionState
            status={status === 'ready' ? 'empty' : status}
            error={error}
            loadingMessage="Loading heritage categories…"
            emptyMessage="No heritage categories are currently defined."
            onRetry={onRetry}
          />
        ) : (
          <ul className="hb-discover-heritage-categories__list" role="list">
            {items.map((category, index) => (
              <li
                className="hb-discover-heritage-categories__item"
                key={category.id ?? `${category.title}-${index}`}
              >
                <CategoryEntry category={category} TitleTag={TitleTag} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
