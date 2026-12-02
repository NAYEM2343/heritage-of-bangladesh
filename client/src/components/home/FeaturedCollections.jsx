import { FEATURED_COLLECTIONS } from '../../data/homepageData.js';
import ArchivalPlateCard from '../ui/ArchivalPlateCard.jsx';
import KanthaDivider from '../ui/KanthaDivider.jsx';
import './FeaturedCollections.css';

/**
 * Curated collections section featuring an asymmetric 7/5 exhibition block
 * followed by a staggered 3-column portrait row on desktop.
 */
export default function FeaturedCollections() {
  const { eyebrow, title, description, leadPlate, secondaryPlates, staggeredPlates } =
    FEATURED_COLLECTIONS;

  return (
    <section
      id="collections"
      className="hb-collections"
      aria-labelledby="collections-heading"
    >
      <div className="hb-collections__container">
        <header className="hb-collections__header">
          <div className="hb-collections__header-main">
            <p className="hb-mono hb-collections__eyebrow">{eyebrow}</p>
            <h2 id="collections-heading" className="hb-h1 hb-collections__title">
              {title}
            </h2>
          </div>
          <p className="hb-lead hb-prose hb-collections__description">
            {description}
          </p>
        </header>

        <KanthaDivider variant="light" />

        <div className="hb-collections__asymmetric">
          <div className="hb-collections__lead-col">
            <ArchivalPlateCard plate={leadPlate} variant="lead" />
          </div>

          <div className="hb-collections__stack-col">
            {secondaryPlates.map((plate) => (
              <ArchivalPlateCard key={plate.id} plate={plate} variant="compact" />
            ))}
          </div>
        </div>

        <div className="hb-collections__staggered">
          {staggeredPlates.map((plate, index) => (
            <div
              key={plate.id}
              className={`hb-collections__staggered-item${
                index === 1 ? ' hb-collections__staggered-item--offset' : ''
              }`}
            >
              <ArchivalPlateCard plate={plate} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
