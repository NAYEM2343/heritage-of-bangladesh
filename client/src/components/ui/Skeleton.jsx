import './Skeleton.css';

/**
 * Primitive skeleton block matching archival design tokens.
 * Variants: 'text' | 'heading' | 'eyebrow' | 'media' | 'rect'
 */
export function Skeleton({
  variant = 'text',
  width,
  height,
  className = '',
  style,
}) {
  const inlineStyle = {
    ...(width !== undefined ? { width } : null),
    ...(height !== undefined ? { height } : null),
    ...style,
  };

  return (
    <span
      className={`hb-skeleton hb-skeleton--${variant}${className ? ` ${className}` : ''}`}
      style={Object.keys(inlineStyle).length > 0 ? inlineStyle : undefined}
      aria-hidden="true"
    />
  );
}

/**
 * Accessible section-level skeleton reserving editorial header and prose space.
 */
export function SkeletonSection({
  label = 'Loading section content…',
  lines = 3,
  className = '',
}) {
  return (
    <section
      className={`hb-skeleton-section${className ? ` ${className}` : ''}`}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="hb-skeleton-sr">{label}</span>
      <div className="hb-skeleton-section__container">
        <div className="hb-skeleton-section__panel" aria-hidden="true">
          <Skeleton variant="eyebrow" />
          <Skeleton variant="heading" width="55%" />
          <div className="hb-skeleton-section__lines">
            {Array.from({ length: lines }, (_, idx) => (
              <Skeleton
                key={idx}
                variant="text"
                width={idx === lines - 1 ? '72%' : '100%'}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Accessible card-grid skeleton reserving space for card thumbnails and metadata.
 */
export function SkeletonCardGrid({
  count = 6,
  label = 'Loading records…',
  className = '',
}) {
  return (
    <div
      className={`hb-skeleton-grid${className ? ` ${className}` : ''}`}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="hb-skeleton-sr">{label}</span>
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className="hb-skeleton-card" aria-hidden="true">
          <Skeleton variant="media" />
          <div className="hb-skeleton-card__body">
            <Skeleton variant="eyebrow" width="42%" />
            <Skeleton variant="heading" width="80%" height="1.35rem" />
            <Skeleton variant="text" width="95%" />
            <Skeleton variant="text" width="65%" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
