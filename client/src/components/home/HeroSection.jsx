import Button from '../ui/Button.jsx';
import { formatPlaceLabel } from './homeFormatters.js';
import './HomeShared.css';
import './HeroSection.css';

function buildScopeItems({
  divisionsCount,
  districtsTotal,
  heritageTotal,
  categoriesTotal,
  destinationsTotal,
}) {
  const items = [];
  if (typeof divisionsCount === 'number' && divisionsCount > 0) {
    items.push(`${divisionsCount} Divisions`);
  }
  if (typeof districtsTotal === 'number' && districtsTotal > 0) {
    items.push(`${districtsTotal} Districts`);
  }
  if (typeof heritageTotal === 'number') {
    items.push(
      `${heritageTotal} ${heritageTotal === 1 ? 'Archive Entry' : 'Archive Entries'}`
    );
  }
  if (typeof categoriesTotal === 'number' && categoriesTotal > 0) {
    items.push(`${categoriesTotal} Categories`);
  }
  if (typeof destinationsTotal === 'number' && destinationsTotal > 0) {
    items.push(`${destinationsTotal} Destinations`);
  }
  return items;
}

/**
 * Hero — The Living Monograph.
 * Introduces the overall platform with live scope figures and one restrained
 * real photograph when available, reserving the interactive map for /destinations.
 */
export default function HeroSection({
  divisionsCount,
  districtsTotal,
  heritageTotal,
  categoriesTotal,
  destinationsTotal,
  heroDestination,
  onHeroImageError,
}) {
  const scopeItems = buildScopeItems({
    divisionsCount,
    districtsTotal,
    heritageTotal,
    categoriesTotal,
    destinationsTotal,
  });

  const placeLabel = heroDestination
    ? formatPlaceLabel(heroDestination.districtName, heroDestination.divisionName)
    : '';
  const hasVisual = Boolean(heroDestination?.primaryImageUrl);

  return (
    <section
      className="hb-home-hero"
      aria-labelledby="home-hero-heading"
    >
      <div
        className={`hb-home-container hb-home-hero__grid${
          hasVisual ? '' : ' hb-home-hero__grid--solo'
        }`}
      >
        <div className="hb-home-hero__copy">
          <p className="hb-eyebrow hb-home-hero__eyebrow">Heritage of Bangladesh</p>
          <h1 id="home-hero-heading" className="hb-display hb-home-hero__title">
            The Living Monograph
          </h1>
          <p className="hb-lead hb-prose hb-home-hero__lead">
            A public cultural and geographic record uniting Bangladesh’s historic
            monuments, regional traditions, living crafts, and mapped field
            destinations across every division.
          </p>

          {scopeItems.length > 0 ? (
            <ul className="hb-home-hero__scope" aria-label="Archive scope">
              {scopeItems.map((label) => (
                <li key={label} className="hb-mono hb-home-hero__scope-item">
                  {label}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="hb-home-hero__actions">
            <Button variant="brand" to="/explore">
              Explore Heritage
            </Button>
            <Button variant="secondary" to="/discover">
              Discover Bangladesh
            </Button>
          </div>
        </div>

        {hasVisual ? (
          <figure className="hb-home-hero__plate">
            <div className="hb-home-hero__media">
              <img
                src={heroDestination.primaryImageUrl}
                alt={
                  placeLabel
                    ? `${heroDestination.name} in ${placeLabel}`
                    : heroDestination.name
                }
                className="hb-home-hero__img"
                decoding="async"
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth === 0) {
                    onHeroImageError?.(heroDestination.primaryImageUrl);
                  }
                }}
                onError={() => onHeroImageError?.(heroDestination.primaryImageUrl)}
              />
            </div>
            <figcaption className="hb-home-hero__caption">
              <span className="hb-home-hero__caption-title">
                {heroDestination.name}
              </span>
              {placeLabel ? (
                <span className="hb-mono hb-home-hero__caption-place">
                  {placeLabel}
                </span>
              ) : null}
            </figcaption>
          </figure>
        ) : null}
      </div>
    </section>
  );
}
