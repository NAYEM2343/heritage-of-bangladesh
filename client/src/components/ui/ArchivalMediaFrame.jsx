import { useState } from 'react';
import './ArchivalMediaFrame.css';

const RATIO_CLASS_MAP = {
  hero: 'hb-media-frame--hero',
  '16/11': 'hb-media-frame--16-11',
  '4/5': 'hb-media-frame--4-5',
  '4/3': 'hb-media-frame--4-3',
  '3/4': 'hb-media-frame--3-4',
};

/**
 * Framed exhibition media container with a 12px Warm Parchment mat (--hb-bg-secondary),
 * locked aspect ratio, and designed archival placeholder when photography is pending.
 */
export default function ArchivalMediaFrame({
  src,
  alt,
  aspectRatio = '4/3',
  plateCode = 'ARCHIVAL PLATE',
  placeholderNote = 'ARCHIVAL PLATE · PHOTOGRAPH PENDING',
  caption,
  className = '',
}) {
  const [hasError, setHasError] = useState(false);
  const ratioClass = RATIO_CLASS_MAP[aspectRatio] || 'hb-media-frame--4-3';
  const showImage = Boolean(src) && !hasError;

  return (
    <figure className={`hb-media-frame${className ? ` ${className}` : ''}`}>
      <div className="hb-media-frame__mat">
        <div className={`hb-media-frame__viewport ${ratioClass}`}>
          {showImage ? (
            <img
              className="hb-media-frame__img"
              src={src}
              alt={alt}
              loading="lazy"
              onError={() => setHasError(true)}
            />
          ) : (
            <div
              className="hb-media-frame__placeholder"
              role="img"
              aria-label={alt || `${plateCode} — ${placeholderNote}`}
            >
              <div className="hb-media-frame__inset" aria-hidden="true">
                <span className="hb-media-frame__code">{plateCode}</span>
                <div className="hb-media-frame__emblem">
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 36 36"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M18 2L34 18L18 34L2 18L18 2Z"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M18 8L28 18L18 28L8 18L18 8Z"
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                    <circle cx="18" cy="18" r="2.2" fill="currentColor" />
                  </svg>
                </div>
                <span className="hb-media-frame__status">{placeholderNote}</span>
              </div>
            </div>
          )}
        </div>
      </div>
      {caption && (
        <figcaption className="hb-media-frame__caption">{caption}</figcaption>
      )}
    </figure>
  );
}
