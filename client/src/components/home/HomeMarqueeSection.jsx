import { useMemo } from 'react';
import { Link } from 'react-router';
import useOffscreenPause from '../motion/useOffscreenPause.js';
import './HomeMarqueeSection.css';

function MarqueeRow({ items, direction = 'left', serif = false, dotTone = 'gold' }) {
  if (!items.length) return null;

  const trackClass =
    direction === 'right'
      ? 'hb-marquee__track hb-marquee__track--right'
      : 'hb-marquee__track hb-marquee__track--left';

  const renderChips = (isClone) =>
    items.map((item) => (
      <Link
        key={`${isClone ? 'clone-' : ''}${item.id}`}
        to={item.to}
        tabIndex={isClone ? -1 : undefined}
        className={`hb-marquee__chip${serif ? ' hb-marquee__chip--serif' : ''}`}
      >
        <span
          className={`hb-marquee__dot${
            dotTone === 'terracotta' ? ' hb-marquee__dot--terracotta' : ''
          }`}
          aria-hidden="true"
        />
        <span>{item.label}</span>
        {item.meta ? <span className="hb-marquee__meta">{item.meta}</span> : null}
      </Link>
    ));

  return (
    <div className="hb-marquee__row">
      <div className={trackClass}>{renderChips(false)}</div>
      <div className={trackClass} aria-hidden="true">
        {renderChips(true)}
      </div>
    </div>
  );
}

export default function HomeMarqueeSection({
  heritage,
  divisionsState,
  categoriesState,
}) {
  const { ref, isVisible } = useOffscreenPause({ rootMargin: '80px 0px' });

  const rowOne = useMemo(() => {
    if (heritage?.status !== 'ready' || !Array.isArray(heritage.records)) {
      return [];
    }
    return heritage.records.slice(0, 14).map((record) => ({
      id: `her-${record.id}`,
      label: record.title,
      meta: record.districtName || record.categoryName || '',
      to: `/heritage/${record.id}`,
    }));
  }, [heritage?.status, heritage?.records]);

  const rowTwo = useMemo(() => {
    const divisions =
      divisionsState?.status === 'ready' && Array.isArray(divisionsState.items)
        ? divisionsState.items.map((division) => ({
            id: `div-${division.id}`,
            label: `${division.name} Division`,
            meta:
              typeof division.districtCount === 'number'
                ? `${division.districtCount} districts`
                : '',
            to: `/discover/${division.slug}`,
          }))
        : [];

    const categories =
      categoriesState?.status === 'ready' && Array.isArray(categoriesState.items)
        ? categoriesState.items.map((cat) => ({
            id: `cat-${cat.id}`,
            label: cat.name,
            meta: '',
            to: `/explore?category=${encodeURIComponent(cat.slug || String(cat.id))}`,
          }))
        : [];

    return [...divisions, ...categories];
  }, [divisionsState?.status, divisionsState?.items, categoriesState?.status, categoriesState?.items]);

  if (rowOne.length === 0 && rowTwo.length === 0) {
    return null;
  }

  return (
    <section
      ref={ref}
      className={`hb-marquee${isVisible ? '' : ' is-paused'}`}
      aria-label="Live archive highlights ticker"
    >
      <MarqueeRow items={rowOne} direction="left" serif dotTone="gold" />
      <MarqueeRow items={rowTwo} direction="right" dotTone="terracotta" />
    </section>
  );
}
