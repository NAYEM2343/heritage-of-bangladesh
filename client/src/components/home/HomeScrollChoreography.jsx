import { m, useReducedMotion, useScroll, useSpring } from 'motion/react';
import './HomeScrollChoreography.css';

const SCROLL_EASE = [0.22, 1, 0.36, 1];

export function HomeScrollProgress() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    restDelta: 0.001,
    restSpeed: 0.001,
  });

  if (reduced) return null;

  return (
    <div className="hb-home-scroll-line" aria-hidden="true">
      <m.div className="hb-home-scroll-line__fill" style={{ scaleX }} />
    </div>
  );
}

export function ScrollHairlineRule({ className = '', delay = 0 }) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <span className={`hb-scroll-rule ${className}`.trim()} aria-hidden="true" />;
  }

  return (
    <m.span
      className={`hb-scroll-rule ${className}`.trim()}
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0.4 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.72, delay, ease: SCROLL_EASE }}
    />
  );
}

export function EditorialReveal({
  children,
  className = '',
  delay = 0,
  y = 24,
  as = 'div',
}) {
  const reduced = useReducedMotion();
  const Tag = m[as] || m.div;

  if (reduced) {
    const StaticTag = as;
    return <StaticTag className={className || undefined}>{children}</StaticTag>;
  }

  return (
    <Tag
      className={className || undefined}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.58, delay, ease: SCROLL_EASE }}
    >
      {children}
    </Tag>
  );
}
