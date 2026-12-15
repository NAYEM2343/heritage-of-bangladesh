import { useCallback } from 'react';

/**
 * Cursor-following spotlight: writes --hb-mx / --hb-my (px) onto the element
 * so CSS can paint a radial highlight. Mouse only; no re-renders.
 */
export default function useSpotlight() {
  return useCallback((e) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--hb-mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--hb-my', `${e.clientY - r.top}px`);
  }, []);
}
