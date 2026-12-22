import { useRef } from 'react';
import { m, useReducedMotion } from 'motion/react';
import './MotionPrimitives.css';

export default function SlidingPillTabs({
  items = [],
  activeKey,
  onSelect,
  layoutId = 'hb-sliding-pill',
  ariaLabel = 'Filter options',
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();
  const buttonRefs = useRef([]);
  const hasActiveMatch = items.some((item) => item.key === activeKey);

  const handleKeyDown = (event, index) => {
    if (items.length === 0) return;

    let nextIndex = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % items.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = items.length - 1;
    }

    if (nextIndex === -1) return;

    event.preventDefault();
    const target = items[nextIndex];
    buttonRefs.current[nextIndex]?.focus();
    onSelect?.(target.key);
  };

  return (
    <div
      className={`hb-pill-tabs ${className}`.trim()}
      role="tablist"
      aria-label={ariaLabel}
    >
      {items.map((item, index) => {
        const isActive = item.key === activeKey;
        const tabIndex = isActive || (!hasActiveMatch && index === 0) ? 0 : -1;

        return (
          <button
            key={item.key}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={item.id}
            tabIndex={tabIndex}
            aria-selected={isActive}
            aria-controls={item.controls}
            className={`hb-pill-tabs__btn ${isActive ? 'is-active' : ''}`.trim()}
            onClick={() => onSelect?.(item.key)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {isActive && (
              <m.span
                layoutId={prefersReducedMotion ? undefined : layoutId}
                className="hb-pill-tabs__indicator"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                aria-hidden="true"
              />
            )}
            <span className="hb-pill-tabs__label">
              {item.label}
              {typeof item.count === 'number' && (
                <span className="hb-pill-tabs__count">{item.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
