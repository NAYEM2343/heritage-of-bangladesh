import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import HomeStatusMessage from './HomeStatusMessage.jsx';
import { EditorialReveal, ScrollHairlineRule } from './HomeScrollChoreography.jsx';
import TiltCard from '../motion/TiltCard.jsx';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './HomeShared.css';
import './RegionsSection.css';

function formatDivisionMeta(division, heritageCount) {
  const parts = [];
  if (typeof division.districtCount === 'number') {
    parts.push(
      `${division.districtCount} ${
        division.districtCount === 1 ? 'District' : 'Districts'
      }`
    );
  }
  if (heritageCount !== null) {
    parts.push(
      `${heritageCount} ${
        heritageCount === 1 ? 'Published Record' : 'Published Records'
      }`
    );
  }
  return parts.join(' · ');
}

/**
 * Explore Bangladesh by Division.
 * Displays all eight divisions in a responsive grid with a representative
 * verified photograph, live published record count, and route to /discover/:divisionSlug.
 */
export default function RegionsSection({
  divisionsState,
  heritage,
  destinationsState,
  onRetry,
}) {
  const { status, items, error } = divisionsState;
  const reduced = useReducedMotion();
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

  const divisionStats = useMemo(() => {
    const counts = new Map();
    const images = new Map();

    if (heritage?.status === 'ready' && Array.isArray(heritage.records)) {
      for (const record of heritage.records) {
        if (record?.divisionId == null) continue;
        counts.set(record.divisionId, (counts.get(record.divisionId) || 0) + 1);
        if (
          !images.has(record.divisionId) &&
          record.primaryImageUrl &&
          !failedUrls.has(record.primaryImageUrl)
        ) {
          images.set(record.divisionId, record.primaryImageUrl);
        }
      }
    }

    if (destinationsState?.status === 'ready' && Array.isArray(destinationsState.items)) {
      for (const dest of destinationsState.items) {
        if (
          dest?.divisionId != null &&
          !images.has(dest.divisionId) &&
          dest.primaryImageUrl &&
          !failedUrls.has(dest.primaryImageUrl)
        ) {
          images.set(dest.divisionId, dest.primaryImageUrl);
        }
      }
    }

    return {
      counts: heritage?.status === 'ready' && heritage?.isComplete ? counts : null,
      images,
    };
  }, [
    heritage?.status,
    heritage?.isComplete,
    heritage?.records,
    destinationsState?.status,
    destinationsState?.items,
    failedUrls,
  ]);

  let body;
  if (status !== 'ready' || items.length === 0) {
    body = (
      <HomeStatusMessage
        status={status === 'ready' ? 'empty' : status}
        error={error}
        loadingMessage="Loading administrative divisions…"
        emptyMessage="No divisions are currently listed."
        onRetry={onRetry}
      />
    );
  } else {
    body = (
      <ul className="hb-regions-sec__grid hb-regions-sec__grid--bento">
        {items.map((division, index) => {
          const heritageCount = divisionStats.counts
            ? divisionStats.counts.get(division.id) ?? 0
            : null;
          const meta = formatDivisionMeta(division, heritageCount);
          const imageUrl = divisionStats.images.get(division.id) ?? null;
          const isFeature = index === 0;
          const isWide = index === 3;
          const itemClasses = [
            'hb-regions-sec__item',
            isFeature ? 'hb-regions-sec__item--feature' : '',
            isWide ? 'hb-regions-sec__item--wide' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <m.li
              key={division.id}
              className={itemClasses}
              initial={reduced ? undefined : { opacity: 0, y: 22 }}
              whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={
                reduced
                  ? undefined
                  : {
                      duration: 0.52,
                      delay: Math.min(index * 0.05, 0.35),
                      ease: [0.22, 1, 0.36, 1],
                    }
              }
            >
              <TiltCard maxTilt={isFeature ? 2.5 : 3.5}>
                <Link
                  to={`/discover/${division.slug}`}
                  className={`hb-regions-sec__card${
                    isFeature ? ' hb-regions-sec__card--feature' : ''
                  }`}
                >
                  {imageUrl ? (
                    <div className="hb-regions-sec__media">
                      <img
                        src={imageUrl}
                        {...getResponsiveImageProps(
                          imageUrl,
                          isFeature
                            ? '(max-width: 640px) 100vw, 720px'
                            : '(max-width: 640px) 100vw, 480px'
                        )}
                        alt={`${division.name} Division heritage`}
                        className="hb-regions-sec__img"
                        loading="lazy"
                        decoding="async"
                        onError={() => markFailed(imageUrl)}
                      />
                    </div>
                  ) : null}

                  <div className="hb-regions-sec__card-body">
                    <div className="hb-regions-sec__head">
                      <span className="hb-regions-sec__name">{division.name}</span>
                      <ArrowRight
                        size={16}
                        strokeWidth={1.6}
                        className="hb-regions-sec__arrow"
                        aria-hidden="true"
                      />
                    </div>
                    {meta ? (
                      <span className="hb-mono hb-regions-sec__meta">{meta}</span>
                    ) : null}
                  </div>
                </Link>
              </TiltCard>
            </m.li>
          );
        })}
      </ul>
    );
  }

  return (
    <section
      id="divisions"
      className="hb-regions-sec"
      aria-labelledby="regions-section-heading"
    >
      <div className="hb-home-container">
        <EditorialReveal>
          <header className="hb-home-section-head">
            <div className="hb-home-section-head__copy">
              <p className="hb-eyebrow hb-home-section-head__eyebrow">
                Regional Geography
              </p>
              <h2
                id="regions-section-heading"
                className="hb-h1 hb-home-section-head__title"
              >
                Explore Bangladesh by Division
              </h2>
              <p className="hb-home-section-head__lead">
                Browse all eight administrative divisions, their constituent
                districts, and published heritage records.
              </p>
            </div>

            <Link to="/destinations" className="hb-home-link">
              <span>View District Map</span>
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </header>
        </EditorialReveal>
        <ScrollHairlineRule />
        {body}
      </div>
    </section>
  );
}
