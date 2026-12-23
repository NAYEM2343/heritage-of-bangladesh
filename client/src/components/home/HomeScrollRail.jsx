import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { ChevronUp, Pause, Play } from 'lucide-react';
import './HomeScrollRail.css';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'divisions', label: 'Divisions' },
  { id: 'categories', label: 'Categories' },
  { id: 'featured', label: 'Featured' },
  { id: 'search', label: 'Archive Search' },
  { id: 'recently-added', label: 'Recently Added' },
  { id: 'statistics', label: 'Statistics' },
];

const AUTO_ADVANCE_MS = 8000;

function padNumber(value) {
  return String(value).padStart(2, '0');
}

export default function HomeScrollRail() {
  const reduced = useReducedMotion();
  const rootRef = useRef(null);
  const autoScrollRef = useRef(false);
  const resumeTimerRef = useRef(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [userScrolling, setUserScrolling] = useState(false);
  const [hidden, setHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  const scrollToIndex = useCallback(
    (index, { isAuto = false } = {}) => {
      const target = SECTIONS[index];
      if (!target) return;
      const el = document.getElementById(target.id);
      if (!el) return;
      if (isAuto) {
        autoScrollRef.current = true;
        window.setTimeout(() => {
          autoScrollRef.current = false;
        }, 1200);
      }
      setActiveIndex(index);
      setStep((prev) => prev + 1);
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    },
    [reduced]
  );

  useEffect(() => {
    const syncVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  useEffect(() => {
    const updateActive = () => {
      const marker = window.innerHeight * 0.38;
      let next = 0;
      for (let i = 0; i < SECTIONS.length; i += 1) {
        const el = document.getElementById(SECTIONS[i].id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= marker) {
          next = i;
        }
      }
      setActiveIndex((prev) => {
        if (prev !== next && !autoScrollRef.current) {
          setStep((s) => s + 1);
        }
        return next;
      });
    };

    const handleUserInteract = () => {
      if (autoScrollRef.current) return;
      setUserScrolling(true);
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = window.setTimeout(() => {
        setUserScrolling(false);
      }, 6000);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });
    window.addEventListener('wheel', handleUserInteract, { passive: true });
    window.addEventListener('touchstart', handleUserInteract, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
      window.removeEventListener('wheel', handleUserInteract);
      window.removeEventListener('touchstart', handleUserInteract);
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const total = SECTIONS.length;
  const active = SECTIONS[activeIndex] ?? SECTIONS[0];
  const autoEnabled = !reduced && !stopped;
  const paused = hovered || focused || open || hidden || userScrolling;

  const handleAdvance = () => {
    const nextIndex = (activeIndex + 1) % total;
    scrollToIndex(nextIndex, { isAuto: true });
  };

  return (
    <nav
      ref={rootRef}
      className="hb-scroll-rail"
      aria-label="Homepage sections"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      <AnimatePresence>
        {open ? (
          <m.ol
            className="hb-scroll-rail__menu"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: reduced ? 0.01 : 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            {SECTIONS.map((section, index) => {
              const isActive = index === activeIndex;
              return (
                <li key={section.id}>
                  <button
                    type="button"
                    className={`hb-scroll-rail__item${isActive ? ' is-active' : ''}`}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => {
                      setOpen(false);
                      scrollToIndex(index);
                    }}
                  >
                    <span className="hb-mono hb-scroll-rail__item-num">
                      {padNumber(index + 1)}
                    </span>
                    <span className="hb-scroll-rail__item-label">{section.label}</span>
                  </button>
                </li>
              );
            })}
          </m.ol>
        ) : null}
      </AnimatePresence>

      <div className="hb-scroll-rail__bar">
        {!reduced ? (
          <button
            type="button"
            className="hb-scroll-rail__toggle"
            aria-label={stopped ? 'Resume auto page scroll' : 'Pause auto page scroll'}
            aria-pressed={stopped}
            title={stopped ? 'Resume auto page scroll' : 'Pause auto page scroll'}
            onClick={() => setStopped((prev) => !prev)}
          >
            {stopped ? <Play size={11} strokeWidth={2.2} /> : <Pause size={11} strokeWidth={2.2} />}
          </button>
        ) : null}

        <button
          type="button"
          className="hb-scroll-rail__pill"
          aria-expanded={open}
          aria-haspopup="true"
          aria-label={`Section ${padNumber(activeIndex + 1)} of ${padNumber(total)}: ${active.label}. Toggle section menu`}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="hb-mono hb-scroll-rail__count">
            <span className="hb-scroll-rail__current">{padNumber(activeIndex + 1)}</span>
            <span className="hb-scroll-rail__sep">/</span>
            <span>{padNumber(total)}</span>
          </span>
          <span className="hb-scroll-rail__dot" aria-hidden="true" />
          <AnimatePresence mode="wait" initial={false}>
            <m.span
              key={active.id}
              className="hb-scroll-rail__name"
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: reduced ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {active.label}
            </m.span>
          </AnimatePresence>
          <ChevronUp
            size={12}
            strokeWidth={2}
            className={`hb-scroll-rail__chev${open ? ' is-open' : ''}`}
            aria-hidden="true"
          />

          {autoEnabled ? (
            <span className="hb-scroll-rail__track" aria-hidden="true">
              <span
                key={`${activeIndex}-${step}`}
                className="hb-scroll-rail__fill"
                style={{
                  animationDuration: `${AUTO_ADVANCE_MS}ms`,
                  animationPlayState: paused ? 'paused' : 'running',
                }}
                onAnimationEnd={handleAdvance}
              />
            </span>
          ) : null}
        </button>
      </div>
    </nav>
  );
}
