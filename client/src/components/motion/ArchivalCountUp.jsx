import { useEffect, useRef } from 'react';
import { useInView, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import './MotionPrimitives.css';

export default function ArchivalCountUp({
  value = 0,
  suffix = '',
  prefix = '',
  className = '',
}) {
  const ref = useRef(null);
  const numericValue = Number.isFinite(Number(value)) ? Number(value) : 0;
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(ref, { once: true, amount: 0.25 });
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, {
    stiffness: 110,
    damping: 22,
    mass: 0.8,
  });

  useEffect(() => {
    if (prefersReducedMotion) {
      if (ref.current) {
        ref.current.textContent = `${prefix}${numericValue.toLocaleString()}${suffix}`;
      }
      return;
    }

    if (isInView) {
      motionValue.set(numericValue);
    }
  }, [isInView, motionValue, numericValue, prefersReducedMotion, prefix, suffix]);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;

    return springValue.on('change', (latest) => {
      if (ref.current) {
        ref.current.textContent = `${prefix}${Math.round(latest).toLocaleString()}${suffix}`;
      }
    });
  }, [prefersReducedMotion, prefix, springValue, suffix]);

  return (
    <span ref={ref} className={`hb-count-up ${className}`.trim()}>
      {`${prefix}${prefersReducedMotion ? numericValue.toLocaleString() : 0}${suffix}`}
    </span>
  );
}
