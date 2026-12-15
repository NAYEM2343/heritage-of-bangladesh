import { m, useReducedMotion } from 'motion/react';
import './SplitText.css';

const EASE = [0.22, 1, 0.36, 1];

/**
 * Word-by-word masked reveal (React Bits "SplitText" idea, built on motion).
 * Words slide up out of a clipping mask with a stagger. Renders plain text
 * under prefers-reduced-motion.
 */
export default function SplitText({ text, delay = 0, stagger = 0.07, className = '' }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={className || undefined}>{text}</span>;

  const words = text.split(' ');
  return (
    <span className={className || undefined}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span className="hb-split__mask">
          <m.span
            className="hb-split__word"
            initial={{ y: '110%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ duration: 0.8, ease: EASE, delay: delay + i * stagger }}
          >
            {word}
          </m.span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </span>
  );
}
