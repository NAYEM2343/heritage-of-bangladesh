import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, m, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight, Pause, Play, Search } from 'lucide-react';
import ArchivalBlurText from '../motion/ArchivalBlurText.jsx';
import useOffscreenPause from '../motion/useOffscreenPause.js';
import { formatPlaceLabel } from './homeFormatters.js';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './HomeShared.css';
import './HeroSection.css';

const SLIDE_DURATION_MS = 7000;

export default function HeroSection({
  heroDestinations = [],
  onHeroImageError,
}) {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const { ref: visibilityRef, isVisible } = useOffscreenPause({ rootMargin: '60px 0px' });
  const prefersReducedMotion = useReducedMotion();

  const [heroQuery, setHeroQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedInside, setIsFocusedInside] = useState(false);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '10%']);

  const slideCount = heroDestinations.length;
  const safeIndex = slideCount > 0 ? activeIndex % slideCount : 0;
  const activeDest = slideCount > 0 ? heroDestinations[safeIndex] : null;
  const isPaused =
    Boolean(prefersReducedMotion) ||
    isUserPaused ||
    isHovered ||
    isFocusedInside ||
    !isVisible ||
    slideCount <= 1;

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, safeIndex, slideCount]);

  const setRefs = (node) => {
    heroRef.current = node;
    visibilityRef(node);
  };

  const handleHeroSearch = (event) => {
    event.preventDefault();
    const trimmed = heroQuery.trim();
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
  };

  const handleBlurCapture = (event) => {
    if (!heroRef.current?.contains(event.relatedTarget)) {
      setIsFocusedInside(false);
    }
  };

  const activePlace = activeDest
    ? formatPlaceLabel(activeDest.districtName, activeDest.divisionName)
    : '';
  const activeHref = activeDest?.slug
    ? `/destinations/${activeDest.slug}`
    : '/destinations';

  return (
    <section
      ref={setRefs}
      className={`hb-home-hero${isPaused ? ' is-paused' : ''}`}
      aria-labelledby="home-hero-heading"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocusedInside(true)}
      onBlurCapture={handleBlurCapture}
    >
      {activeDest?.primaryImageUrl ? (
        <div className="hb-home-hero__canvas" aria-hidden="true">
          <AnimatePresence initial={false} mode="sync">
            <m.img
              key={activeDest.id ?? activeDest.primaryImageUrl}
              src={activeDest.primaryImageUrl}
              {...getResponsiveImageProps(activeDest.primaryImageUrl, '100vw')}
              alt=""
              className="hb-home-hero__bg-img"
              style={prefersReducedMotion ? undefined : { y: bgY }}
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.02 }
              }
              animate={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1.08 }
              }
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{
                opacity: { duration: prefersReducedMotion ? 0.01 : 1.05, ease: [0.22, 1, 0.36, 1] },
                scale: { duration: SLIDE_DURATION_MS / 1000, ease: 'linear' },
              }}
              decoding="async"
              onLoad={(e) => {
                if (e.currentTarget.naturalWidth === 0) {
                  onHeroImageError?.(activeDest.primaryImageUrl);
                }
              }}
              onError={() => onHeroImageError?.(activeDest.primaryImageUrl)}
            />
          </AnimatePresence>
          <div className="hb-home-hero__scrim" />
        </div>
      ) : null}

      <div className="hb-home-container hb-home-hero__inner">
        <div className="hb-home-hero__copy">
          <ArchivalBlurText
            text="Heritage of Bangladesh"
            as="h1"
            id="home-hero-heading"
            className="hb-display hb-home-hero__title"
            delay={0.05}
            stagger={0.055}
          />

          <p className="hb-home-hero__lead">
            Monuments, rivers, living crafts, and regional traditions across every
            district of Bangladesh.
          </p>

          <form
            className="hb-home-hero__search"
            role="search"
            aria-label="Search Bangladesh heritage archive"
            onSubmit={handleHeroSearch}
          >
            <label htmlFor="hero-heritage-search" className="hb-sr-only">
              Search heritage records
            </label>
            <Search
              size={17}
              strokeWidth={1.85}
              className="hb-home-hero__search-icon"
              aria-hidden="true"
            />
            <input
              id="hero-heritage-search"
              type="search"
              className="hb-home-hero__search-input"
              placeholder="Search sites, crafts, rivers…"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
            />
            <button
              type="submit"
              className="hb-home-hero__search-btn"
              aria-label="Search archive"
            >
              <span className="hb-home-hero__search-btn-label">Search</span>
              <Search
                size={16}
                strokeWidth={2}
                className="hb-home-hero__search-btn-icon"
                aria-hidden="true"
              />
            </button>
          </form>
        </div>

        {slideCount > 0 ? (
          <div className="hb-home-hero__switcher" aria-label="Featured destinations slideshow">
            <div className="hb-home-hero__active-meta">
              <Link to={activeHref} className="hb-home-hero__active-link">
                <span className="hb-home-hero__active-copy">
                  <span className="hb-home-hero__active-name">{activeDest.name}</span>
                  {activePlace ? (
                    <span className="hb-mono hb-home-hero__active-place">
                      {activePlace}
                    </span>
                  ) : null}
                </span>
                <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden="true" />
              </Link>

              {slideCount > 1 && !prefersReducedMotion ? (
                <button
                  type="button"
                  className="hb-home-hero__pause-btn"
                  onClick={() => setIsUserPaused((prev) => !prev)}
                  aria-pressed={isUserPaused}
                  aria-label={isUserPaused ? 'Resume slideshow' : 'Pause slideshow'}
                  title={isUserPaused ? 'Resume slideshow' : 'Pause slideshow'}
                >
                  {isUserPaused ? (
                    <Play size={14} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Pause size={14} strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              ) : null}
            </div>

            <div className="hb-home-hero__thumbs" role="tablist" aria-label="Choose featured photo">
              {heroDestinations.map((dest, index) => {
                const isActive = index === safeIndex;
                return (
                  <button
                    key={dest.id ?? index}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show ${dest.name}`}
                    className={`hb-home-hero__thumb${isActive ? ' is-active' : ''}`}
                    onClick={() => setActiveIndex(index)}
                  >
                    <img
                      src={dest.primaryImageUrl}
                      {...getResponsiveImageProps(dest.primaryImageUrl, '140px')}
                      alt=""
                      className="hb-home-hero__thumb-img"
                      decoding="async"
                      draggable={false}
                      onError={() => onHeroImageError?.(dest.primaryImageUrl)}
                    />
                    {isActive ? (
                      <span
                        key={`prog-${safeIndex}`}
                        className="hb-home-hero__thumb-progress"
                        style={{ animationDuration: `${SLIDE_DURATION_MS}ms` }}
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
