import { useEffect, useRef, useState } from 'react';
import { motion, useInView, animate, useReducedMotion } from 'motion/react';
import Button from '../ui/Button.jsx';
import { formatPlaceLabel } from './homeFormatters.js';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './HomeShared.css';
import './HeroSection.css';

function buildScopeItems({
  divisionsCount,
  districtsTotal,
  heritageTotal,
  categoriesTotal,
  destinationsTotal,
}) {
  const items = [];
  if (typeof divisionsCount === 'number' && divisionsCount > 0) {
    items.push({ id: 'divisions', value: divisionsCount, label: 'Divisions' });
  }
  if (typeof districtsTotal === 'number' && districtsTotal > 0) {
    items.push({ id: 'districts', value: districtsTotal, label: 'Districts' });
  }
  if (typeof heritageTotal === 'number') {
    items.push({
      id: 'heritage',
      value: heritageTotal,
      label: heritageTotal === 1 ? 'Archive Entry' : 'Archive Entries',
    });
  }
  if (typeof categoriesTotal === 'number' && categoriesTotal > 0) {
    items.push({ id: 'categories', value: categoriesTotal, label: 'Categories' });
  }
  if (typeof destinationsTotal === 'number' && destinationsTotal > 0) {
    items.push({ id: 'destinations', value: destinationsTotal, label: 'Destinations' });
  }
  return items;
}

/** Counts up from 0 to `value` once it scrolls into view, or shows `value` immediately under reduced motion. */
function AnimatedNumber({ value }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-10% 0px' });
  const shouldReduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(() => (shouldReduceMotion ? value : 0));

  useEffect(() => {
    if (shouldReduceMotion || !isInView) return undefined;
    const controls = animate(0, value, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [isInView, shouldReduceMotion, value]);

  return <span ref={ref}>{shouldReduceMotion ? value : display}</span>;
}

const copyVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

export default function HeroSection({
  divisionsCount,
  districtsTotal,
  heritageTotal,
  categoriesTotal,
  destinationsTotal,
  heroDestination,
  onHeroImageError,
}) {
  const scopeItems = buildScopeItems({
    divisionsCount,
    districtsTotal,
    heritageTotal,
    categoriesTotal,
    destinationsTotal,
  });

  const placeLabel = heroDestination
    ? formatPlaceLabel(heroDestination.districtName, heroDestination.divisionName)
    : '';
  const hasVisual = Boolean(heroDestination?.primaryImageUrl);

  return (
    <section className="hb-home-hero" aria-labelledby="home-hero-heading">
      <div className="hb-home-hero__glow" aria-hidden="true" />
      <div
        className={`hb-home-container hb-home-hero__grid${
          hasVisual ? '' : ' hb-home-hero__grid--solo'
        }`}
      >
        <motion.div
          className="hb-home-hero__copy"
          variants={copyVariants}
          initial="hidden"
          animate="show"
        >
          <motion.p variants={itemVariants} className="hb-eyebrow hb-home-hero__eyebrow">
            Heritage of Bangladesh
          </motion.p>
          <motion.h1
            variants={itemVariants}
            id="home-hero-heading"
            className="hb-display hb-home-hero__title"
          >
            The Living Monograph
          </motion.h1>
          <motion.p variants={itemVariants} className="hb-lead hb-prose hb-home-hero__lead">
            A public cultural and geographic record uniting Bangladesh’s historic
            monuments, regional traditions, living crafts, and mapped field
            destinations across every division.
          </motion.p>

          {scopeItems.length > 0 ? (
            <motion.ul
              variants={itemVariants}
              className="hb-home-hero__scope"
              aria-label="Archive scope"
            >
              {scopeItems.map((item) => (
                <li key={item.id} className="hb-mono hb-home-hero__scope-item">
                  <span className="hb-home-hero__scope-value">
                    <AnimatedNumber value={item.value} />
                  </span>{' '}
                  {item.label}
                </li>
              ))}
            </motion.ul>
          ) : null}

          <motion.div variants={itemVariants} className="hb-home-hero__actions">
            <Button variant="brand" to="/explore">
              Explore Heritage
            </Button>
            <Button variant="secondary" to="/discover">
              Discover Bangladesh
            </Button>
          </motion.div>
        </motion.div>

        {hasVisual ? (
          <motion.figure
            className="hb-home-hero__plate"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          >
            <div className="hb-home-hero__media">
              <img
                src={heroDestination.primaryImageUrl}
                {...getResponsiveImageProps(
                  heroDestination.primaryImageUrl,
                  '(max-width: 768px) 100vw, 560px'
                )}
                alt={
                  placeLabel
                    ? `${heroDestination.name} in ${placeLabel}`
                    : heroDestination.name
                }
                className="hb-home-hero__img"
                decoding="async"
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth === 0) {
                    onHeroImageError?.(heroDestination.primaryImageUrl);
                  }
                }}
                onError={() => onHeroImageError?.(heroDestination.primaryImageUrl)}
              />
            </div>
            <figcaption className="hb-home-hero__caption">
              <span className="hb-home-hero__caption-title">
                {heroDestination.name}
              </span>
              {placeLabel ? (
                <span className="hb-mono hb-home-hero__caption-place">
                  {placeLabel}
                </span>
              ) : null}
            </figcaption>
          </motion.figure>
        ) : null}
      </div>
    </section>
  );
}