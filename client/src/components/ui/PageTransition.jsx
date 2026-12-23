import { m, useReducedMotion } from 'motion/react';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export default function PageTransition({ children, className = '' }) {
  const shouldReduceMotion = useReducedMotion();

  const variants = shouldReduceMotion
    ? {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        exit: { opacity: 1 },
      }
    : {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      };

  const transition = shouldReduceMotion
    ? { duration: 0.01 }
    : { duration: 0.2, ease: EDITORIAL_EASE };

  return (
    <m.div
      className={className || undefined}
      variants={variants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={transition}
    >
      {children}
    </m.div>
  );
}
