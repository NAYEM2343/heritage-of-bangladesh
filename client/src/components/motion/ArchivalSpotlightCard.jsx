import { useRef } from 'react';
import { m, useReducedMotion } from 'motion/react';
import './MotionPrimitives.css';

const ALLOWED_TAGS = new Set([
  'article',
  'div',
  'li',
  'section',
  'aside',
  'figure',
]);

export default function ArchivalSpotlightCard({
  children,
  className = '',
  as = 'article',
  index = 0,
  ...props
}) {
  const cardRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const MotionTag = ALLOWED_TAGS.has(as) ? m[as] : m.article;

  const handlePointerMove = (event) => {
    if (
      prefersReducedMotion ||
      event.pointerType === 'touch' ||
      !cardRef.current
    ) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--hb-spot-x', `${event.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--hb-spot-y', `${event.clientY - rect.top}px`);
  };

  return (
    <MotionTag
      ref={cardRef}
      className={`hb-spotlight-card ${className}`.trim()}
      onPointerMove={handlePointerMove}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.42,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
      {...props}
    >
      <span className="hb-spotlight-card__glow" aria-hidden="true" />
      <div className="hb-spotlight-card__inner">{children}</div>
    </MotionTag>
  );
}
