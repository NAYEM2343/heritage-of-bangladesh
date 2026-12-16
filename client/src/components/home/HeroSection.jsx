import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import { m, useInView, animate, useReducedMotion, useScroll, useTransform } from 'motion/react';
import Button from '../ui/Button.jsx';
import SplitText from '../ui/SplitText.jsx';
import Magnetic from '../ui/Magnetic.jsx';
import { formatPlaceLabel } from './homeFormatters.js';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './HomeShared.css';
import './HeroSection.css';
import HeroParticles from './HeroParticles.jsx';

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
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const plateY = useTransform(scrollYProgress, [0, 1], [0, shouldReduceMotion ? 0 : 60]);
  const [heroQuery, setHeroQuery] = useState('');

  const handleHeroSearch = (event) => {
    event.preventDefault();
    const trimmed = heroQuery.trim();
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
  };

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
    <section ref={sectionRef} className="hb-home-hero" aria-labelledby="home-hero-heading">
      <div className="hb-home-hero__glow" aria-hidden="true" />
      <div className="hb-home-hero__orbs" aria-hidden="true">
        <span className="hb-home-hero__orb hb-home-hero__orb--a" />
        <span className="hb-home-hero__orb hb-home-hero__orb--b" />
        <span className="hb-home-hero__orb hb-home-hero__orb--c" />
      </div>
      <div className="hb-home-hero__grid-lines" aria-hidden="true" />
      <HeroParticles />
      <div
        className={`hb-home-container hb-home-hero__grid${
          hasVisual ? '' : ' hb-home-hero__grid--solo'
        }`}
      >
        <m.div
          className="hb-home-hero__copy"
          variants={copyVariants}
          initial="hidden"
          animate="show"
        >
          <m.p variants={itemVariants} className="hb-eyebrow hb-home-hero__eyebrow">
            The Living Monograph
          </m.p>
          <m.h1
            variants={itemVariants}
            id="home-hero-heading"
            className="hb-display hb-home-hero__title"
          >
            <SplitText text="Heritage of Bangladesh" delay={0.15} />
          </m.h1>
          <m.p variants={itemVariants} className="hb-lead hb-prose hb-home-hero__lead">
            A curated national archive documenting Bangladesh’s historic
            monuments, riverine geography, indigenous agriculture, regional
            fruits and flora, folk music, and living crafts across all eight
            divisions.
          </m.p>

          <m.form
            variants={itemVariants}
            className="hb-home-hero__search"
            role="search"
            aria-label="Search Bangladesh heritage archive"
            onSubmit={handleHeroSearch}
          >
            <label htmlFor="hero-heritage-search" className="hb-sr-only">
              Search heritage records
            </label>
            <div className="hb-home-hero__search-field">
              <Search
                size={18}
                strokeWidth={1.75}
                className="hb-home-hero__search-icon"
                aria-hidden="true"
              />
              <input
                id="hero-heritage-search"
                type="search"
                className="hb-home-hero__search-input"
                placeholder="Search monuments, crafts, rivers, fruits…"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
              />
            </div>
            <button type="submit" className="hb-btn hb-btn--brand hb-home-hero__search-btn">
              Search Archive
            </button>
          </m.form>

          {scopeItems.length > 0 ? (
            <m.ul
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
            </m.ul>
          ) : null}

          <m.div variants={itemVariants} className="hb-home-hero__actions">
            <Magnetic>
              <Button variant="primary" to="/explore">
                Explore the Heritage
              </Button>
            </Magnetic>
            <Magnetic>
              <Button variant="secondary" href="#divisions">
                Explore by Division
              </Button>
            </Magnetic>
          </m.div>
        </m.div>

        {hasVisual ? (
          <m.figure
            className="hb-home-hero__plate"
            style={{ y: plateY }}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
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
          </m.figure>
        ) : null}
      </div>
    </section>
  );
}