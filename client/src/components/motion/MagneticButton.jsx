import { useRef } from 'react';
import { m, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

export default function MagneticButton({
  children,
  strength = 0.22,
  maxOffset = 7,
  className = '',
}) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 20, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 260, damping: 20, mass: 0.4 });

  const canMagnetize = () =>
    !prefersReducedMotion &&
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const handlePointerMove = (event) => {
    if (!canMagnetize() || event.pointerType === 'touch' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (event.clientY - (rect.top + rect.height / 2)) * strength;
    x.set(Math.max(-maxOffset, Math.min(maxOffset, dx)));
    y.set(Math.max(-maxOffset, Math.min(maxOffset, dy)));
  };

  const handlePointerLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <m.div
      ref={ref}
      className={`hb-magnetic-wrap ${className}`.trim()}
      style={prefersReducedMotion ? undefined : { x: springX, y: springY }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </m.div>
  );
}
