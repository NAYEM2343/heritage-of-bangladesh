import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  AnimatePresence,
  m,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, Search } from 'lucide-react';
import ArchivalBlurText from '../motion/ArchivalBlurText.jsx';
import useOffscreenPause from '../motion/useOffscreenPause.js';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './HomeShared.css';
import './HeroSection.css';

const SLIDE_DURATION_MS = 6000;

function padNumber(value) {
  return String(value).padStart(2, '0');
}

export default function HeroSection({
  slides = [],
  slidesLoading = false,
  onHeroImageError,
}) {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const heroRef = useRef(null);
  const { ref: visibilityRef, isVisible } = useOffscreenPause({ rootMargin: '60px 0px' });

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -32]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.82], [1, 0]);

  const [heroQuery, setHeroQuery] = useState('');
  const [[step], setStep] = useState([0, 1]);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [hidden, setHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  const count = slides.length;
  const index = count > 0 ? ((step % count) + count) % count : 0;
  const activeSlide = count > 0 ? slides[index] : null;
  const many = count > 1;
  const auto = many && !reduced && !stopped;
  const paused = hovered || focused || hidden || !isVisible;

  const go = (delta) => {
    if (!many || !delta) return;
    setStep(([prev]) => [prev + delta, Math.sign(delta)]);
  };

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
      setFocused(false);
    }
  };

  return (
    <section
      id="overview"
      ref={setRefs}
      className="hb-home-hero"
      aria-labelledby="home-hero-heading"
      aria-roledescription={many ? 'carousel' : undefined}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={handleBlurCapture}
      onKeyDown={(e) => {
        if (e.target.closest('input, textarea, select')) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          go(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          go(1);
        }
      }}
    >
      <div className="hb-home-hero__canvas" aria-hidden="true">
        <m.div
          className="hb-home-hero__parallax"
          style={reduced ? undefined : { y: bgY, scale: bgScale }}
        >
          {activeSlide?.image ? (
            <AnimatePresence initial={false} mode="sync">
              <m.img
                key={activeSlide.key}
                src={activeSlide.image}
                {...getResponsiveImageProps(activeSlide.image, '100vw')}
                alt=""
                className="hb-home-hero__bg-img"
                initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 1.02 }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1.09 }}
                exit={{ opacity: 0 }}
                transition={{
                  opacity: { duration: reduced ? 0.01 : 0.95, ease: [0.22, 1, 0.36, 1] },
                  scale: { duration: SLIDE_DURATION_MS / 1000, ease: 'linear' },
                }}
                decoding="async"
                fetchPriority="high"
                draggable={false}
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth === 0) {
                    onHeroImageError?.(activeSlide.image);
                  }
                }}
                onError={() => onHeroImageError?.(activeSlide.image)}
              />
            </AnimatePresence>
          ) : null}
        </m.div>
        <div className="hb-home-hero__scrim" />
      </div>

      <div className="hb-home-container hb-home-hero__inner">
        <m.div
          className="hb-home-hero__copy"
          style={reduced ? undefined : { y: copyY, opacity: copyOpacity }}
        >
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
        </m.div>

        {activeSlide ? (
          <div className="hb-home-hero__feature-bar">
            <AnimatePresence mode="wait">
              <m.div
                key={activeSlide.key}
                className="hb-home-hero__meta"
                initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reduced ? 0.01 : 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="hb-home-hero__meta-top">
                  <span className="hb-mono hb-home-hero__slide-num">
                    {padNumber(index + 1)} / {padNumber(count)}
                  </span>
                  {activeSlide.category ? (
                    <span className="hb-mono hb-home-hero__category">
                      {activeSlide.category}
                    </span>
                  ) : null}
                </div>

                <Link to={activeSlide.to} className="hb-home-hero__meta-link">
                  <span className="hb-home-hero__meta-copy">
                    <span className="hb-home-hero__meta-title">{activeSlide.title}</span>
                    {activeSlide.place ? (
                      <span className="hb-mono hb-home-hero__meta-place">
                        {activeSlide.place}
                      </span>
                    ) : null}
                  </span>
                  <ArrowUpRight size={17} strokeWidth={1.9} aria-hidden="true" />
                </Link>
              </m.div>
            </AnimatePresence>

            {many ? (
              <div className="hb-home-hero__controls">
                <div className="hb-home-hero__dots" aria-label="Choose background slide">
                  {slides.map((slide, i) => (
                    <button
                      key={slide.key}
                      type="button"
                      className="hb-home-hero__dot"
                      aria-label={`Show ${slide.title}`}
                      aria-current={i === index ? 'true' : undefined}
                      onClick={() => go(i - index)}
                    >
                      {i === index && auto ? (
                        <span
                          key={step}
                          className="hb-home-hero__progress"
                          style={{
                            animationDuration: `${SLIDE_DURATION_MS}ms`,
                            animationPlayState: paused ? 'paused' : 'running',
                          }}
                          onAnimationEnd={() => go(1)}
                        />
                      ) : null}
                    </button>
                  ))}
                </div>

                <div className="hb-home-hero__btns">
                  {!reduced ? (
                    <button
                      type="button"
                      className="hb-home-hero__btn"
                      aria-label={stopped ? 'Resume slideshow' : 'Pause slideshow'}
                      aria-pressed={stopped}
                      onClick={() => setStopped((prev) => !prev)}
                    >
                      {stopped ? <Play size={15} /> : <Pause size={15} />}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="hb-home-hero__btn"
                    aria-label="Previous slide"
                    onClick={() => go(-1)}
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <button
                    type="button"
                    className="hb-home-hero__btn"
                    aria-label="Next slide"
                    onClick={() => go(1)}
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : slidesLoading ? (
          <div
            className="hb-home-hero__feature-skeleton"
            role="status"
            aria-label="Loading featured heritage"
          />
        ) : null}
      </div>
    </section>
  );
}
