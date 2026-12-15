import { Suspense, lazy } from 'react';
import Button from '../ui/Button.jsx';
import Reveal from '../ui/Reveal.jsx';
import './HomeShared.css';
import './FeaturedMapSection.css';

const DestinationsDistrictMap = lazy(
  () => import('../destinations/DestinationsDistrictMap.jsx')
);

/**
 * Explore Bangladesh — Featured Map Section.
 * Presents a prominent cartographic preview using DestinationsDistrictMap
 * unmodified (no pins or interactive panel) and routes directly to /destinations.
 */
export default function FeaturedMapSection({
  districtsTotal,
  destinationsTotal,
}) {
  const scopeParts = [];
  if (typeof districtsTotal === 'number' && districtsTotal > 0) {
    scopeParts.push(`${districtsTotal} Districts`);
  }
  if (typeof destinationsTotal === 'number' && destinationsTotal > 0) {
    scopeParts.push(`${destinationsTotal} Mapped Destinations`);
  }

  return (
    <section
      className="hb-featured-map hb-surface-dark"
      aria-labelledby="featured-map-heading"
    >
      <div className="hb-home-container hb-featured-map__grid">
        <Reveal>
          <div className="hb-featured-map__editorial">
            <p className="hb-eyebrow hb-featured-map__eyebrow">
              National Atlas
            </p>
            <h2
              id="featured-map-heading"
              className="hb-h1 hb-featured-map__title"
            >
              Explore Bangladesh
            </h2>
            <p className="hb-lead hb-prose hb-featured-map__lead">
              The Destinations atlas maps heritage landmarks and travel sites
              across every district of Bangladesh. Open the full interactive map
              to select any district and inspect verified site pins, coordinates,
              and regional entries.
            </p>

            {scopeParts.length > 0 ? (
              <p className="hb-mono hb-featured-map__scope">
                {scopeParts.join(' · ')}
              </p>
            ) : null}

            <div className="hb-featured-map__actions">
              <Button variant="primary" to="/destinations">
                Explore the Map
              </Button>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="hb-featured-map__preview" inert>
            <Suspense
              fallback={
                <div className="hb-featured-map__loading" role="status">
                  Loading regional atlas preview…
                </div>
              }
            >
              <DestinationsDistrictMap />
            </Suspense>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
