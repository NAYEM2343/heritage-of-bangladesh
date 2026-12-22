import { useRef } from 'react';
import { m, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

export default function TiltCard({
  children,
  maxTilt = 4,
  className = '',
}) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const springX = useSpring(rotateX, { stiffness: 240, damping: 24, mass: 0.6 });
  const springY = useSpring(rotateY, { stiffness: 240, damping: 24, mass: 0.6 });

  const canTilt = () =>
    !prefersReducedMotion &&
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const handlePointerMove = (event) => {
    if (!canTilt() || event.pointerType === 'touch' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    rotateX.set(-py * maxTilt * 2);
    rotateY.set(px * maxTilt * 2);
  };

  const handlePointerLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <m.div
      ref={ref}
      className={`hb-tilt-card ${className}`.trim()}
      style={
        prefersReducedMotion
          ? undefined
          : { rotateX: springX, rotateY: springY, transformPerspective: 900 }
      }
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </m.div>
  );
}
