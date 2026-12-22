import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { m, animate, useMotionValue, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './DraggableCarousel.css';

export default function DraggableCarousel({
  children,
  label = 'Heritage carousel',
  hint = 'Drag or use arrows to browse',
  className = '',
}) {
  const items = Children.toArray(children);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const didDragRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();
  const x = useMotionValue(0);
  const [maxScroll, setMaxScroll] = useState(0);
  const [currentX, setCurrentX] = useState(0);

  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const nextMax = Math.max(0, track.scrollWidth - viewport.clientWidth);
    setMaxScroll(nextMax);
    if (x.get() < -nextMax) {
      x.set(-nextMax);
    }
  }, [x]);

  useEffect(() => {
    measure();
    const unsub = x.on('change', (latest) => setCurrentX(latest));

    let resizeObserver;
    if (typeof ResizeObserver !== 'undefined' && viewportRef.current && trackRef.current) {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(viewportRef.current);
      resizeObserver.observe(trackRef.current);
    }

    window.addEventListener('resize', measure);
    return () => {
      unsub();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [items.length, measure, x]);

  const stepBy = (direction) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const step = Math.max(260, Math.round(viewport.clientWidth * 0.78));
    if (prefersReducedMotion) {
      viewport.scrollBy({ left: direction * step, behavior: 'auto' });
      return;
    }
    const target = Math.max(-maxScroll, Math.min(0, x.get() - direction * step));
    animate(x, target, { duration: 0.42, ease: [0.22, 1, 0.36, 1] });
  };

  const handleClickCapture = (event) => {
    if (didDragRef.current) {
      event.preventDefault();
      event.stopPropagation();
      didDragRef.current = false;
    }
  };

  const canPrev = prefersReducedMotion ? true : currentX < -2;
  const canNext = prefersReducedMotion ? true : currentX > -(maxScroll - 2) && maxScroll > 0;

  return (
    <div className={`hb-carousel ${className}`.trim()} aria-label={label}>
      <div className="hb-carousel__controls">
        <span className="hb-carousel__hint">{hint}</span>
        <div className="hb-carousel__btns">
          <button
            type="button"
            className="hb-carousel__btn"
            aria-label="Previous items"
            disabled={!canPrev}
            onClick={() => stepBy(-1)}
          >
            <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="hb-carousel__btn"
            aria-label="Next items"
            disabled={!canNext}
            onClick={() => stepBy(1)}
          >
            <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={viewportRef} className="hb-carousel__viewport">
        <m.div
          ref={trackRef}
          className="hb-carousel__track"
          style={prefersReducedMotion ? undefined : { x }}
          drag={prefersReducedMotion || maxScroll <= 0 ? false : 'x'}
          dragDirectionLock
          dragConstraints={{ left: -maxScroll, right: 0 }}
          dragElastic={0.08}
          dragTransition={{ power: 0.25, timeConstant: 200 }}
          onDragStart={() => {
            didDragRef.current = false;
          }}
          onDrag={(_, info) => {
            if (Math.abs(info.offset.x) > 8) {
              didDragRef.current = true;
            }
          }}
          onDragEnd={() => {
            window.setTimeout(() => {
              didDragRef.current = false;
            }, 60);
          }}
          onClickCapture={handleClickCapture}
        >
          {items.map((child, index) => (
            <div key={child.key ?? index} className="hb-carousel__slide">
              {child}
            </div>
          ))}
        </m.div>
      </div>
    </div>
  );
}
