import './ImageAttribution.css';

/**
 * Accessible caption + photographer credit, license, and verifiable source link.
 */
export default function ImageAttribution({
  caption,
  author,
  licenseName,
  licenseUrl,
  sourceUrl,
  sourceName,
}) {
  const hasCredit = Boolean(author || licenseName || sourceUrl);
  if (!caption && !hasCredit) return null;

  return (
    <figcaption className="hb-image-attribution">
      {caption ? (
        <span className="hb-image-attribution__caption">{caption}</span>
      ) : null}

      {hasCredit ? (
        <span className="hb-image-attribution__meta">
          {author ? (
            <span className="hb-image-attribution__item">
              Photo: {author}
            </span>
          ) : null}

          {licenseName ? (
            <span className="hb-image-attribution__item">
              License:{' '}
              {licenseUrl ? (
                <a
                  href={licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hb-image-attribution__link"
                >
                  {licenseName}
                </a>
              ) : (
                licenseName
              )}
            </span>
          ) : null}

          {sourceUrl ? (
            <span className="hb-image-attribution__item">
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hb-image-attribution__link"
              >
                {sourceName ? `Source (${sourceName})` : 'View original source'}
              </a>
            </span>
          ) : null}
        </span>
      ) : null}
    </figcaption>
  );
}
