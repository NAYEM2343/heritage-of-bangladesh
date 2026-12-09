import { useId, useState } from 'react';
import { Link } from 'react-router';
import DiscoverSectionState from './DiscoverSectionState.jsx';
import './DiscoverFeaturedStories.css';

function StoryCard({ story, TitleTag }) {
  const [failedSrc, setFailedSrc] = useState(null);

  const image = typeof story.image === 'string' ? story.image.trim() : '';
  const showImage = Boolean(image) && failedSrc !== image;
  const alt = typeof story.imageAlt === 'string' ? story.imageAlt : story.title;
  const href = typeof story.href === 'string' ? story.href.trim() : '';
  const isInternalRoute = href.startsWith('/');

  return (
    <article
      className={`hb-discover-featured-stories__card${
        href ? ' hb-discover-featured-stories__card--linked' : ''
      }`}
    >
      <div className="hb-discover-featured-stories__media">
        {showImage ? (
          <img
            className="hb-discover-featured-stories__image"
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
            className="hb-discover-featured-stories__placeholder"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="hb-discover-featured-stories__body">
        {story.category && (
          <p className="hb-discover-featured-stories__category">
            {story.category}
          </p>
        )}

        <TitleTag className="hb-discover-featured-stories__title">
          {isInternalRoute ? (
            <Link className="hb-discover-featured-stories__link" to={href}>
              {story.title}
            </Link>
          ) : href ? (
            <a className="hb-discover-featured-stories__link" href={href}>
              {story.title}
            </a>
          ) : (
            story.title
          )}
        </TitleTag>

        {story.description && (
          <p className="hb-discover-featured-stories__description">
            {story.description}
          </p>
        )}

        <svg
          className="hb-discover-featured-stories__indicator"
          viewBox="0 0 40 12"
          width="40"
          height="12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M1 6h37M33 1.5 38 6l-5 4.5" />
        </svg>
      </div>
    </article>
  );
}

/**
 * Editorial section of published heritage stories for the Discover page.
 */
export default function DiscoverFeaturedStories({
  stories = [],
  status = 'ready',
  error = null,
  onRetry,
  heading = 'Featured archive entries',
  headingLevel = 2,
}) {
  const headingId = `hb-discover-featured-stories-heading-${useId()}`;

  const items = Array.isArray(stories)
    ? stories.filter(
        (story) => story && typeof story.title === 'string' && story.title.trim()
      )
    : [];

  const level = Math.min(5, Math.max(2, Number(headingLevel) || 2));
  const Heading = `h${level}`;
  const TitleTag = `h${level + 1}`;

  const listClass =
    'hb-discover-featured-stories__list' +
    (items.length === 3 ? ' hb-discover-featured-stories__list--editorial' : '');

  return (
    <section
      className="hb-discover-featured-stories"
      aria-labelledby={headingId}
    >
      <div className="hb-discover-featured-stories__inner">
        <header className="hb-discover-featured-stories__header">
          <Heading
            id={headingId}
            className="hb-discover-featured-stories__heading"
          >
            {heading}
          </Heading>
        </header>

        {status !== 'ready' || items.length === 0 ? (
          <DiscoverSectionState
            status={status === 'ready' ? 'empty' : status}
            error={error}
            loadingMessage="Loading published heritage entries…"
            emptyMessage="No published heritage entries are currently available."
            onRetry={onRetry}
          />
        ) : (
          <ul className={listClass} role="list">
            {items.map((story, index) => (
              <li
                className="hb-discover-featured-stories__item"
                key={story.id ?? `${story.title}-${index}`}
              >
                <StoryCard story={story} TitleTag={TitleTag} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
