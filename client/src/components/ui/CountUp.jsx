import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';

/** Counts from 0 to `value` once visible; shows the value immediately under reduced motion. */
export default function CountUp({ value, duration = 1.1 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const reduce = useReducedMotion();
  const target = Number(value);
  const valid = Number.isFinite(target);
  const [display, setDisplay] = useState(reduce || !valid ? target : 0);

  useEffect(() => {
    if (reduce || !valid || !inView) return undefined;
    const controls = animate(0, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, reduce, valid, target, duration]);

  return <span ref={ref}>{valid ? display : value}</span>;
}
