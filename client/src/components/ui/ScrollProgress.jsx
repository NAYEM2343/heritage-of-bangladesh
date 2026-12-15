import { m, useScroll, useSpring, useReducedMotion } from 'motion/react';
import './ScrollProgress.css';

/** Thin gold reading-progress bar fixed to the top of the viewport. */
export default function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  if (reduce) return null;
  return <m.div className="hb-scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}
