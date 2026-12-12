import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, MapPin } from 'lucide-react';
import ImageAttribution from '../common/ImageAttribution.jsx';
import MediaPlaceholder from '../common/MediaPlaceholder.jsx';
import { getResponsiveImageProps } from '../../utils/responsiveImage.js';
import './DestinationDetailContent.css';

function formatPlace(districtName, divisionName) {
  const parts = [districtName, divisionName]
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean);
  if (parts.length === 2 && parts[0].toLowerCase() === parts[1].toLowerCase()) {
    return parts[0];
  }
  return parts.join(', ');
}

function formatCoordinate(lat, lon) {
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return `${lat.toFixed(5)}° N, ${lon.toFixed(5)}° E`;
}

function formatLocationType(type) {
  if (typeof type !== 'string' || !type.trim()) return null;
  return type
    .trim()
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function toParagraphs(text) {
  if (typeof text !== 'string') return [];
  return text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Editorial detail view for one published tourist destination, including
 * verified imagery, coordinates/locations, visitor details, and explicitly
 * linked heritage records from destination.linkedHeritageRecords.
 */
export default function DestinationDetailContent({ destination }) {
  const titleId = `hb-dest-detail-title-${useId()}`;
  const [failedUrls, setFailedUrls] = useState(() => new Set());

  useEffect(() => {
    setFailedUrls(new Set());
  }, [destination?.id]);

  if (!destination || typeof destination !== 'object') return null;

  const markFailed = (url) => {
    if (!url) return;
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  const placeLabel = formatPlace(
    destination.districtName,
    destination.divisionName
  );
  const paragraphs = toParagraphs(destination.description);

  const rawImages =
    Array.isArray(destination.images) && destination.images.length > 0
      ? destination.images
      : destination.primaryImageUrl
        ? [
            {
              id: 'primary',
              imageUrl: destination.primaryImageUrl,
              caption: null,
              isPrimary: true,
            },
          ]
        : [];
  const validImages = rawImages.filter(
    (img) => img?.imageUrl && !failedUrls.has(img.imageUrl)
  );
  const leadImage = validImages[0] ?? null;
  const galleryImages = validImages.slice(1);

  const primaryCoord = formatCoordinate(
    destination.latitude,
    destination.longitude
  );
  const locations = Array.isArray(destination.locations)
    ? destination.locations
    : [];
  const linkedHeritage = Array.isArray(destination.linkedHeritageRecords)
    ? destination.linkedHeritageRecords
    : [];

  const facts = [];
  if (destination.categoryName) {
    facts.push({ label: 'Category', value: destination.categoryName });
  }
  if (destination.districtName) {
    facts.push({ label: 'District', value: destination.districtName });
  }
  if (destination.divisionName) {
    facts.push({
      label: 'Division',
      value: destination.divisionSlug ? (
        <Link
          to={`/discover/${destination.divisionSlug}`}
          className="hb-dest-detail-content__inline-link"
        >
          {destination.divisionName}
        </Link>
      ) : (
        destination.divisionName
      ),
    });
  }
  if (destination.bestSeason) {
    facts.push({ label: 'Best Season', value: destination.bestSeason });
  }
  if (destination.entryInfo) {
    facts.push({ label: 'Visitor Info', value: destination.entryInfo });
  }
  if (primaryCoord) {
    facts.push({ label: 'Coordinates', value: primaryCoord });
  }

  return (
    <article
      className="hb-dest-detail-content"
      aria-labelledby={titleId}
    >
      <header className="hb-dest-detail-content__header">
        {destination.categoryName ? (
          <p className="hb-eyebrow hb-dest-detail-content__category">
            {destination.categoryName}
          </p>
        ) : null}

        <h1 id={titleId} className="hb-display hb-dest-detail-content__title">
          {destination.name}
        </h1>

        {placeLabel ? (
          <p className="hb-dest-detail-content__location">{placeLabel}</p>
        ) : null}
      </header>

      {leadImage ? (
        <figure className="hb-dest-detail-content__figure">
          <img
            src={leadImage.imageUrl}
            {...getResponsiveImageProps(
              leadImage.imageUrl,
              '(max-width: 768px) 100vw, 1200px'
            )}
            alt={leadImage.caption || destination.name}
            className="hb-dest-detail-content__image"
            decoding="async"
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth === 0) {
                markFailed(leadImage.imageUrl);
              }
            }}
            onError={() => markFailed(leadImage.imageUrl)}
          />
          <ImageAttribution
            caption={leadImage.caption}
            author={leadImage.author}
            licenseName={leadImage.licenseName}
            licenseUrl={leadImage.licenseUrl}
            sourceUrl={leadImage.originalSourceUrl}
            sourceName={leadImage.originalSourceUrl ? 'Wikimedia Commons' : null}
          />
        </figure>
      ) : (
        <div className="hb-dest-detail-content__figure">
          <MediaPlaceholder
            variant="detail"
            category={destination.categoryName}
            title={destination.name}
          />
        </div>
      )}

      {galleryImages.length > 0 ? (
        <div
          className="hb-dest-detail-content__gallery"
          aria-label="Additional photographs"
        >
          {galleryImages.map((img, index) => (
            <figure
              key={img.id ?? `${img.imageUrl}-${index}`}
              className="hb-dest-detail-content__gallery-item"
            >
              <img
                src={img.imageUrl}
                {...getResponsiveImageProps(
                  img.imageUrl,
                  '(max-width: 640px) 100vw, 480px'
                )}
                alt={img.caption || `${destination.name} photograph`}
                className="hb-dest-detail-content__gallery-img"
                loading="lazy"
                decoding="async"
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth === 0) {
                    markFailed(img.imageUrl);
                  }
                }}
                onError={() => markFailed(img.imageUrl)}
              />
              {img.caption ? (
                <figcaption className="hb-dest-detail-content__caption">
                  {img.caption}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : null}

      {paragraphs.length > 0 ? (
        <div className="hb-dest-detail-content__body">
          {paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      ) : null}

      {facts.length > 0 ? (
        <dl className="hb-dest-detail-content__facts">
          {facts.map((fact) => (
            <div className="hb-dest-detail-content__fact" key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {locations.length > 0 ? (
        <section
          className="hb-dest-detail-content__subsec"
          aria-labelledby="dest-locations-heading"
        >
          <h2
            id="dest-locations-heading"
            className="hb-h2 hb-dest-detail-content__subsec-title"
          >
            Geographical Locations
          </h2>
          <ul className="hb-dest-detail-content__locations">
            {locations.map((loc) => {
              const typeLabel = formatLocationType(loc.locationType);
              const coord = formatCoordinate(loc.latitude, loc.longitude);
              return (
                <li
                  key={loc.id}
                  className="hb-dest-detail-content__location-item"
                >
                  <div className="hb-dest-detail-content__location-head">
                    <span className="hb-h3 hb-dest-detail-content__location-name">
                      {loc.title}
                    </span>
                    {typeLabel ? (
                      <span className="hb-mono hb-dest-detail-content__location-type">
                        {typeLabel}
                      </span>
                    ) : null}
                  </div>
                  {coord ? (
                    <p className="hb-mono hb-dest-detail-content__coord">
                      <MapPin size={14} strokeWidth={1.6} aria-hidden="true" />
                      <span>{coord}</span>
                    </p>
                  ) : null}
                  {loc.description ? (
                    <p className="hb-dest-detail-content__location-desc">
                      {loc.description}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {linkedHeritage.length > 0 ? (
        <section
          className="hb-dest-detail-content__subsec hb-dest-detail-content__heritage"
          aria-labelledby="dest-related-heritage-heading"
        >
          <h2
            id="dest-related-heritage-heading"
            className="hb-h2 hb-dest-detail-content__subsec-title"
          >
            Related Heritage Records
          </h2>
          <ul className="hb-dest-detail-content__heritage-list">
            {linkedHeritage.map((record) => {
              const meta = [
                record.categoryName,
                record.districtName,
                record.specialtyTag,
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <li
                  key={record.id}
                  className="hb-dest-detail-content__heritage-item"
                >
                  {meta ? (
                    <p className="hb-mono hb-dest-detail-content__heritage-meta">
                      {meta}
                    </p>
                  ) : null}
                  <h3 className="hb-h3 hb-dest-detail-content__heritage-title">
                    <Link
                      to={`/heritage/${record.id}`}
                      className="hb-dest-detail-content__heritage-link"
                    >
                      {record.title}
                    </Link>
                  </h3>
                  {record.summary ? (
                    <p className="hb-dest-detail-content__heritage-summary">
                      {record.summary}
                    </p>
                  ) : null}
                  <Link
                    to={`/heritage/${record.id}`}
                    className="hb-dest-detail-content__heritage-cta"
                  >
                    <span>View heritage record</span>
                    <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
