import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { ChevronUp } from 'lucide-react';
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

function padNumber(value) {
  return String(value).padStart(2, '0');
}

export default function HomeScrollRail() {
  const reduced = useReducedMotion();
  const rootRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [open, setOpen] = useState(false);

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
      setActiveIndex(next);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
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

  const jumpTo = (id) => {
    const el = document.getElementById(id);
    setOpen(false);
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <nav ref={rootRef} className="hb-scroll-rail" aria-label="Homepage sections">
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
                    onClick={() => jumpTo(section.id)}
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
        <span className="hb-scroll-rail__name">{active.label}</span>
        <ChevronUp
          size={12}
          strokeWidth={2}
          className={`hb-scroll-rail__chev${open ? ' is-open' : ''}`}
          aria-hidden="true"
        />
      </button>
    </nav>
  );
}
