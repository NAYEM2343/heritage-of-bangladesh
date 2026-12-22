import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import HomeStatusMessage from './HomeStatusMessage.jsx';
import Reveal from '../ui/Reveal.jsx';
import ArchivalSpotlightCard from '../motion/ArchivalSpotlightCard.jsx';
import DraggableCarousel from '../motion/DraggableCarousel.jsx';
import { formatPlaceLabel } from './homeFormatters.js';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './HomeShared.css';
import './HomeCardsSection.css';

/**
 * Recently Added.
 * Displays the most recently published heritage records (excluding those
 * already shown in Featured Heritage), hiding missing images cleanly.
 */
export default function HomeRecentlyAddedSection({
  heritageStatus,
  heritageError,
  records,
  onRetry,
}) {
  const [failedUrls, setFailedUrls] = useState(() => new Set());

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
  if (heritageStatus !== 'ready' || records.length === 0) {
    body = (
      <HomeStatusMessage
        status={heritageStatus === 'ready' ? 'empty' : heritageStatus}
        error={heritageError}
        loadingMessage="Loading recently published records…"
        emptyMessage="No recently published heritage records are available."
        onRetry={onRetry}
      />
    );
  } else {
    body = (
      <DraggableCarousel
        label="Recently added heritage records"
        hint="Drag or use arrows to browse recent additions"
      >
        {records.map((record, index) => {
          const place = formatPlaceLabel(record.districtName, record.divisionName);
          const hasImage =
            Boolean(record.primaryImageUrl) &&
            !failedUrls.has(record.primaryImageUrl);

          return (
            <ArchivalSpotlightCard
              key={record.id}
              className="hb-home-cards__card"
              index={index}
            >
              {hasImage ? (
                <Link
                  to={`/heritage/${record.id}`}
                  className="hb-home-cards__media"
                  tabIndex={-1}
                  aria-hidden="true"
                  draggable={false}
                >
                  <img
                    src={record.primaryImageUrl}
                    {...getResponsiveImageProps(
                      record.primaryImageUrl,
                      '(max-width: 640px) 100vw, 480px'
                    )}
                    alt={place ? `${record.title} — ${place}` : record.title}
                    className="hb-home-cards__img"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    onError={() => markFailed(record.primaryImageUrl)}
                  />
                </Link>
              ) : null}

              <div className="hb-home-cards__body">
                {record.categoryName ? (
                  <p className="hb-mono hb-home-cards__category">
                    {record.categoryName}
                  </p>
                ) : null}
                <h3 className="hb-h3 hb-home-cards__title">
                  <Link
                    to={`/heritage/${record.id}`}
                    className="hb-home-cards__link"
                    draggable={false}
                  >
                    {record.title}
                  </Link>
                </h3>
                {record.summary ? (
                  <p className="hb-home-cards__summary">{record.summary}</p>
                ) : null}
                {place ? (
                  <p className="hb-mono hb-home-cards__location">{place}</p>
                ) : null}
              </div>
            </ArchivalSpotlightCard>
          );
        })}
      </DraggableCarousel>
    );
  }

  return (
    <section
      id="recently-added"
      className="hb-home-cards hb-home-cards--alt"
      aria-labelledby="home-recent-heading"
    >
      <div className="hb-home-container">
        <Reveal>
          <header className="hb-home-section-head">
            <div className="hb-home-section-head__copy">
              <p className="hb-eyebrow hb-home-section-head__eyebrow">
                Archive Additions
              </p>
              <h2
                id="home-recent-heading"
                className="hb-h1 hb-home-section-head__title"
              >
                Recently Added
              </h2>
              <p className="hb-home-section-head__lead">
                The latest published entries added to the national heritage
                monograph across Bangladesh.
              </p>
            </div>

            <Link to="/explore?sort=newest" className="hb-home-link">
              <span>View Newest in Archive</span>
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </header>
        </Reveal>

        <Reveal delay={0.08}>{body}</Reveal>
      </div>
    </section>
  );
}
