import { Fragment } from 'react';
import { m, useReducedMotion } from 'motion/react';
import './MotionPrimitives.css';

export default function ArchivalBlurText({
  text = '',
  as: Tag = 'h1',
  className = '',
  delay = 0,
  stagger = 0.045,
  ...props
}) {
  const prefersReducedMotion = useReducedMotion();
  const words = String(text).trim().split(/\s+/).filter(Boolean);

  if (prefersReducedMotion || words.length === 0) {
    return (
      <Tag className={className} {...props}>
        {text}
      </Tag>
    );
  }

  return (
    <Tag
      className={`hb-blur-text ${className}`.trim()}
      aria-label={text}
      {...props}
    >
      {words.map((word, index) => (
        <Fragment key={`${index}-${word}`}>
          <m.span
            className="hb-blur-text__word"
            aria-hidden="true"
            initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{
              duration: 0.48,
              delay: delay + index * stagger,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {word}
          </m.span>
          {index < words.length - 1 ? <span className="hb-blur-text__space" aria-hidden="true"> </span> : null}
        </Fragment>
      ))}
    </Tag>
  );
}
