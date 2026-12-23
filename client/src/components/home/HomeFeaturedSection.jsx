import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import {
  m,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import HomeStatusMessage from './HomeStatusMessage.jsx';
import { EditorialReveal, ScrollHairlineRule } from './HomeScrollChoreography.jsx';
import ArchivalSpotlightCard from '../motion/ArchivalSpotlightCard.jsx';
import { formatPlaceLabel } from './homeFormatters.js';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './HomeShared.css';
import './HomeCardsSection.css';
import './HomeFeaturedRunway.css';

function padIndex(value) {
  return String(value).padStart(2, '0');
}

function useIsDesktop() {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 1024px)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (event) => setMatches(event.matches);
    setMatches(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return matches;
}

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

export function buildDiverseShowcaseItems({
  heritageRecords = [],
  destinations = [],
  targetCount = 12,
}) {
  const selected = [];
  const seenUrls = new Set();
  const seenHeritageCategories = new Set();
  const seenDestCategories = new Set();

  const heritageWithImages = heritageRecords.filter((r) => Boolean(r?.primaryImageUrl));
  const heritagePool = heritageWithImages.length > 0 ? heritageWithImages : heritageRecords;

  for (const rec of heritagePool) {
    if (selected.length >= targetCount) break;
    const catKey = rec.categorySlug || rec.categoryName || String(rec.categoryId);
    const imgUrl = rec.primaryImageUrl || null;
    if (seenHeritageCategories.has(catKey)) continue;
    if (imgUrl && seenUrls.has(imgUrl)) continue;
    seenHeritageCategories.add(catKey);
    if (imgUrl) seenUrls.add(imgUrl);
    selected.push({
      key: `heritage-${rec.id}`,
      title: rec.title,
      to: `/heritage/${rec.id}`,
      primaryImageUrl: imgUrl,
      eyebrow: rec.categoryName || 'Heritage',
      categoryKey: `h:${catKey}`,
      summary: rec.summary || '',
      place: formatPlaceLabel(rec.districtName, rec.divisionName),
    });
  }

  const destWithImages = destinations.filter((d) => Boolean(d?.primaryImageUrl) && Boolean(d?.slug));

  for (const dest of destWithImages) {
    if (selected.length >= targetCount) break;
    const catKey = dest.categorySlug || dest.categoryName || 'destination';
    if (seenDestCategories.has(catKey)) continue;
    if (seenUrls.has(dest.primaryImageUrl)) continue;
    seenDestCategories.add(catKey);
    seenUrls.add(dest.primaryImageUrl);
    selected.push({
      key: `destination-${dest.slug}`,
      title: dest.name,
      to: `/destinations/${dest.slug}`,
      primaryImageUrl: dest.primaryImageUrl,
      eyebrow: dest.categoryName ? `Destination · ${dest.categoryName}` : 'Destination',
      categoryKey: `d:${catKey}`,
      summary: dest.description || dest.summary || '',
      place: formatPlaceLabel(dest.districtName, dest.divisionName),
    });
  }

  for (const dest of destWithImages) {
    if (selected.length >= targetCount) break;
    if (seenUrls.has(dest.primaryImageUrl)) continue;
    const key = `destination-${dest.slug}`;
    if (selected.some((item) => item.key === key)) continue;
    seenUrls.add(dest.primaryImageUrl);
    selected.push({
      key,
      title: dest.name,
      to: `/destinations/${dest.slug}`,
      primaryImageUrl: dest.primaryImageUrl,
      eyebrow: dest.categoryName ? `Destination · ${dest.categoryName}` : 'Destination',
      categoryKey: `d:${dest.categorySlug || dest.categoryName || dest.slug}`,
      summary: dest.description || dest.summary || '',
      place: formatPlaceLabel(dest.districtName, dest.divisionName),
    });
  }

  const heritageItems = selected.filter((item) => item.key.startsWith('heritage-'));
  const destItems = selected.filter((item) => item.key.startsWith('destination-'));
  const interleaved = [];
  let hIdx = 0;
  let dIdx = 0;

  while (hIdx < heritageItems.length || dIdx < destItems.length) {
    if (hIdx < heritageItems.length) interleaved.push(heritageItems[hIdx++]);
    if (hIdx < heritageItems.length) interleaved.push(heritageItems[hIdx++]);
    if (dIdx < destItems.length) interleaved.push(destItems[dIdx++]);
  }

  return interleaved.slice(0, targetCount);
}

function FeaturedCard({ item, index, hasImage, onImageError }) {
  const href = item.to || `/heritage/${item.id}`;
  const eyebrow = item.eyebrow || item.categoryName || 'Heritage';
  const place = item.place || formatPlaceLabel(item.districtName, item.divisionName);

  return (
    <div className="hb-exhibition-card-slot">
      <ArchivalSpotlightCard className="hb-home-cards__card" index={index}>
        {hasImage ? (
          <Link
            to={href}
            className="hb-home-cards__media"
            tabIndex={-1}
            aria-hidden="true"
            draggable={false}
          >
            <img
              src={item.primaryImageUrl}
              {...getResponsiveImageProps(
                item.primaryImageUrl,
                '(max-width: 640px) 100vw, 480px'
              )}
              alt={place ? `${item.title} — ${place}` : item.title}
              className="hb-home-cards__img"
              loading="lazy"
              decoding="async"
              draggable={false}
              onError={() => onImageError(item.primaryImageUrl)}
            />
          </Link>
        ) : null}

        <div className="hb-home-cards__body">
          <p className="hb-mono hb-home-cards__category">{eyebrow}</p>
          <h3 className="hb-h3 hb-home-cards__title">
            <Link to={href} className="hb-home-cards__link" draggable={false}>
              {item.title}
            </Link>
          </h3>
          {item.summary ? (
            <p className="hb-home-cards__summary">{item.summary}</p>
          ) : null}
          {place ? (
            <p className="hb-mono hb-home-cards__location">{place}</p>
          ) : null}
        </div>
      </ArchivalSpotlightCard>
    </div>
  );
}

function PinnedExhibitionRunway({ records, failedUrls, onImageError }) {
  const runwayRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const counterRef = useRef(null);
  const [maxShift, setMaxShift] = useState(0);

  useEffect(() => {
    const measure = () => {
      if (!viewportRef.current || !trackRef.current) return;
      const shift = Math.max(
        0,
        trackRef.current.scrollWidth - viewportRef.current.clientWidth
      );
      setMaxShift(shift);
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (viewportRef.current) ro.observe(viewportRef.current);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [records.length]);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });
  const x = useTransform(smoothProgress, [0, 1], [0, -maxShift]);

  const total = records.length;
  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    if (!counterRef.current || total === 0) return;
    const clamped = Math.max(0, Math.min(1, latest));
    const current = Math.min(total, Math.floor(clamped * total) + 1);
    counterRef.current.textContent = `${padIndex(current)} / ${padIndex(total)}`;
  });

  const runwayHeight = maxShift > 0 ? `calc(100svh + ${Math.round(maxShift)}px)` : 'auto';

  return (
    <div
      ref={runwayRef}
      className="hb-exhibition-runway"
      style={{ height: runwayHeight }}
    >
      <div className="hb-exhibition-stage">
        <div className="hb-home-container">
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
                A cross-category showcase spanning Bangladesh’s monuments, rivers,
                agriculture, flora, cuisine, folk music, crafts, and destinations.
              </p>
            </div>

            <Link to="/explore" className="hb-home-link">
              <span>Explore All Records</span>
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </header>
        </div>

        <div ref={viewportRef} className="hb-exhibition-viewport">
          <m.div ref={trackRef} className="hb-exhibition-track" style={{ x }}>
            {records.map((item, index) => {
              const hasImage =
                Boolean(item.primaryImageUrl) && !failedUrls.has(item.primaryImageUrl);
              return (
                <FeaturedCard
                  key={item.key || item.id}
                  item={item}
                  index={index}
                  hasImage={hasImage}
                  onImageError={onImageError}
                />
              );
            })}
          </m.div>
        </div>

        <div className="hb-home-container hb-exhibition-footer">
          <div className="hb-exhibition-progress-track" aria-hidden="true">
            <m.div
              className="hb-exhibition-progress-fill"
              style={{ scaleX: smoothProgress }}
            />
          </div>
          <span ref={counterRef} className="hb-mono hb-exhibition-counter">
            {`01 / ${padIndex(total)}`}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function HomeFeaturedSection({
  heritageStatus,
  heritageError,
  records,
  onRetry,
}) {
  const reduced = useReducedMotion();
  const isDesktop = useIsDesktop();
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

  const canPin = heritageStatus === 'ready' && records.length > 1 && isDesktop && !reduced;

  if (canPin) {
    return (
      <section
        id="featured"
        className="hb-exhibition-section hb-exhibition-section--pinned"
        aria-labelledby="home-featured-heading"
      >
        <PinnedExhibitionRunway
          records={records}
          failedUrls={failedUrls}
          onImageError={markFailed}
        />
      </section>
    );
  }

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
      <div
        className="hb-exhibition-snap"
        role="region"
        aria-label="Featured heritage records"
      >
        {records.map((item, index) => {
          const hasImage =
            Boolean(item.primaryImageUrl) && !failedUrls.has(item.primaryImageUrl);
          return (
            <FeaturedCard
              key={item.key || item.id}
              item={item}
              index={index}
              hasImage={hasImage}
              onImageError={markFailed}
            />
          );
        })}
      </div>
    );
  }

  return (
    <section
      id="featured"
      className="hb-exhibition-section"
      aria-labelledby="home-featured-heading"
    >
      <div className="hb-home-container">
        <EditorialReveal>
          <header className="hb-home-section-head hb-exhibition-head">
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
                A cross-category showcase spanning Bangladesh’s monuments, rivers,
                agriculture, flora, cuisine, folk music, crafts, and destinations.
              </p>
            </div>

            <Link to="/explore" className="hb-home-link">
              <span>Explore All Records</span>
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </header>
        </EditorialReveal>
        <ScrollHairlineRule className="hb-exhibition-rule" />
        <EditorialReveal delay={0.08}>{body}</EditorialReveal>
      </div>
    </section>
  );
}
