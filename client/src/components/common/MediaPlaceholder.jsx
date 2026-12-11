import './MediaPlaceholder.css';

/**
 * Consistent, clearly identifiable archival placeholder for heritage and
 * destination records that do not yet have a verified photograph.
 *
 * @param {object} props
 * @param {'card'|'thumb'|'detail'} [props.variant='card']
 * @param {string} [props.category]
 * @param {string} [props.title]
 */
export default function MediaPlaceholder({
  variant = 'card',
  category,
  title,
}) {
  const isThumb = variant === 'thumb';
  const isDetail = variant === 'detail';
  const label = isThumb ? 'Photo pending' : 'Archival photograph pending';

  return (
    <div
      className={`hb-media-placeholder hb-media-placeholder--${variant}`}
      role="img"
      aria-label={
        title
          ? `${title} — archival photograph not yet available`
          : 'Archival photograph not yet available'
      }
    >
      <div className="hb-media-placeholder__frame" aria-hidden="true">
        <svg
          className="hb-media-placeholder__icon"
          viewBox="0 0 64 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="4"
            y="6"
            width="56"
            height="36"
            rx="3"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeDasharray="3 3"
          />
          <path
            d="M14 34L25 22L34 30L42 21L50 34H14Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="16" r="3" stroke="currentColor" strokeWidth="1.6" />
        </svg>

        {!isThumb && (
          <div className="hb-media-placeholder__text">
            {category ? (
              <span className="hb-media-placeholder__category">{category}</span>
            ) : null}
            <span className="hb-media-placeholder__label">{label}</span>
            {isDetail && title ? (
              <span className="hb-media-placeholder__sub">
                No verified public-archive photograph is currently available for{' '}
                {title}.
              </span>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
