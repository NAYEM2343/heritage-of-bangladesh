import { m, useReducedMotion, useScroll, useSpring } from 'motion/react';
import './MotionPrimitives.css';

export default function EditorialProgressBar({ className = '' }) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
    restSpeed: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <div className={`hb-reading-rail ${className}`.trim()} aria-hidden="true">
      <m.div className="hb-reading-rail__fill" style={{ scaleX }} />
    </div>
  );
}
