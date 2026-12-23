import { m, useReducedMotion } from 'motion/react';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

/**
 * Lightweight scroll-reveal wrapper using motion/react.
 * Animates opacity and a subtle upward shift once when entering the viewport,
 * and renders immediately without motion when prefers-reduced-motion is enabled.
 */
export default function Reveal({ children, delay = 0, className = '' }) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className || undefined}>{children}</div>;
  }

  return (
    <m.div
      className={className || undefined}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.45, delay, ease: EDITORIAL_EASE }}
    >
      {children}
    </m.div>
  );
}
