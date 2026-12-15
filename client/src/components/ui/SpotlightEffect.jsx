import { useEffect } from 'react';

/** Cards that get the cursor spotlight. Keep in sync with styles/effects.css. */
const SELECTOR = [
  '.hb-home-cards__card', '.hb-home-cats__card', '.hb-regions-sec__card',
  '.hb-product-card', '.hb-guide-card', '.hb-post-card', '.hb-folio-card',
  '.hb-plate-card', '.hb-division-destinations__card', '.hb-related-destinations__card',
  '.hb-discover-featured-stories__card', '.hb-discover-pathways__card', '.hb-home-stats__card',
].join(',');

/**
 * One passive, rAF-throttled pointer listener that feeds --hb-mx / --hb-my
 * to whichever card is under a mouse cursor. No per-card handlers or re-renders.
 */
export default function SpotlightEffect() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame = 0;
    const onMove = (e) => {
      if (frame) return;
      const { target, clientX, clientY } = e;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const card = target instanceof Element ? target.closest(SELECTOR) : null;
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--hb-mx', `${clientX - r.left}px`);
        card.style.setProperty('--hb-my', `${clientY - r.top}px`);
      });
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
