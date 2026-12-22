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
    stiffness: 190,
    damping: 26,
    mass: 0.55,
    restDelta: 0.01,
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
      if (!ref.current) return;
      const snapped =
        Math.abs(latest - numericValue) < 0.5 ? numericValue : Math.round(latest);
      ref.current.textContent = `${prefix}${snapped.toLocaleString()}${suffix}`;
    });
  }, [numericValue, prefersReducedMotion, prefix, springValue, suffix]);

  return (
    <span ref={ref} className={`hb-count-up ${className}`.trim()}>
      {`${prefix}${prefersReducedMotion ? numericValue.toLocaleString() : 0}${suffix}`}
    </span>
  );
}
