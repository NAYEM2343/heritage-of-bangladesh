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
 * Selects up to `limit` diverse published records that have verified photographs,
 * prioritizing distinct categories across Bangladesh.
 */
export function selectFeaturedHeritage(records, limit = 6) {
  if (!Array.isArray(records) || records.length === 0) return [];
  const withImage = records.filter((r) => Boolean(r?.primaryImageUrl));
  const pool = withImage.length > 0 ? withImage : records;

  const picked = [];
  const seenIds = new Set();
  const seenCategories = new Set();

  for (const rec of pool) {
    if (picked.length >= limit) break;
    const catKey = rec.categorySlug || rec.categoryName || String(rec.categoryId);
    if (!seenCategories.has(catKey)) {
      seenCategories.add(catKey);
      seenIds.add(rec.id);
      picked.push(rec);
    }
  }

  for (const rec of pool) {
    if (picked.length >= limit) break;
    if (!seenIds.has(rec.id)) {
      seenIds.add(rec.id);
      picked.push(rec);
    }
  }

  return picked;
}

/**
 * Featured Heritage.
 * Displays selected published heritage records with real photographs, title,
 * location, category, and short summary, linking directly to /heritage/:id.
 */
export default function HomeFeaturedSection({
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
        loadingMessage="Loading featured heritage records…"
        emptyMessage="No featured heritage records are currently available."
        onRetry={onRetry}
      />
    );
  } else {
    body = (
      <DraggableCarousel
        label="Featured heritage records"
        hint="Drag or use arrows to explore featured records"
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
      id="featured"
      className="hb-home-cards"
      aria-labelledby="home-featured-heading"
    >
      <div className="hb-home-container">
        <Reveal>
          <header className="hb-home-section-head">
            <div className="hb-home-section-head__copy">
              <p className="hb-eyebrow hb-home-section-head__eyebrow">
                Curated Highlights
              </p>
              <h2
                id="home-featured-heading"
                className="hb-h1 hb-home-section-head__title"
              >
                Featured Heritage
              </h2>
              <p className="hb-home-section-head__lead">
                Selected documented entries representing Bangladesh’s natural
                landscapes, agricultural traditions, regional foods, and crafts.
              </p>
            </div>

            <Link to="/explore" className="hb-home-link">
              <span>Explore All Records</span>
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </header>
        </Reveal>

        <Reveal delay={0.08}>{body}</Reveal>
      </div>
    </section>
  );
}
