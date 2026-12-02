import ArchivalMediaFrame from './ArchivalMediaFrame.jsx';
import './AsymmetricFolioCard.css';

/**
 * Asymmetric 55% media / 45% narrative folio module for CulturalStories.
 * Stacks with media first on mobile; alternates media side on desktop (>= 1024px).
 */
export default function AsymmetricFolioCard({ story }) {
  const isMediaRight = story.mediaPosition === 'right';

  return (
    <article
      className={`hb-folio-card${isMediaRight ? ' hb-folio-card--reverse' : ''}`}
    >
      <div className="hb-folio-card__media">
        <ArchivalMediaFrame
          src={story.imageSrc}
          alt={story.alt}
          aspectRatio="4/3"
          plateCode={`${story.plateCode} · SAMPLE EXHIBITION`}
        />
      </div>

      <div className="hb-folio-card__content">
        <span className="hb-mono hb-folio-card__folio">{story.folioNumber}</span>
        <span className="hb-eyebrow hb-folio-card__eyebrow">{story.eyebrow}</span>
        <h3 className="hb-folio-card__title hb-h2">{story.craftName}</h3>
        <p className="hb-folio-card__bn hb-bn-display" lang="bn">
          {story.banglaTitle}
        </p>
        <p className="hb-folio-card__narrative hb-prose">{story.narrative}</p>

        <dl className="hb-folio-card__meta">
          {story.meta.map((item) => (
            <div className="hb-folio-card__meta-item" key={item.label}>
              <dt className="hb-mono hb-folio-card__meta-label">{item.label}</dt>
              <dd className="hb-folio-card__meta-value">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
