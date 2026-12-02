import './KanthaDivider.css';

/**
 * Architectural Kantha running-stitch rule with optional centered diamond motif.
 */
export default function KanthaDivider({
  variant = 'light',
  withMotif = true,
  className = '',
}) {
  return (
    <div
      className={`hb-kantha-divider hb-kantha-divider--${variant}${className ? ` ${className}` : ''}`}
      role="separator"
      aria-hidden="true"
    >
      <span className="hb-kantha-divider__line" />
      {withMotif && (
        <span className="hb-kantha-divider__motif">
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M9 1L17 9L9 17L1 9L9 1Z"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <path
              d="M9 4.5L13.5 9L9 13.5L4.5 9L9 4.5Z"
              stroke="currentColor"
              strokeWidth="1"
            />
            <circle cx="9" cy="9" r="1.4" fill="currentColor" />
          </svg>
        </span>
      )}
      <span className="hb-kantha-divider__line" />
    </div>
  );
}
