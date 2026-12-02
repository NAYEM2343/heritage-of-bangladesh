import { motion, useReducedMotion } from 'motion/react';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

/**
 * Reusable editorial page transition using motion/react.
 * Uses cubic-bezier(0.22, 1, 0.36, 1) and respects prefers-reduced-motion.
 */
export default function PageTransition({ children, className = '' }) {
  const shouldReduceMotion = useReducedMotion();

  const variants = shouldReduceMotion
    ? {
        initial: { opacity: 1, y: 0 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 1, y: 0 },
      }
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -6 },
      };

  const transition = shouldReduceMotion
    ? { duration: 0.01 }
    : { duration: 0.28, ease: EDITORIAL_EASE };

  return (
    <motion.div
      className={className || undefined}
      variants={variants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={transition}
    >
      {children}
    </motion.div>
  );
}
