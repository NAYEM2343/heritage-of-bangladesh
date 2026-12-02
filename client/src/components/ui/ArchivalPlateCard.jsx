import ArchivalMediaFrame from './ArchivalMediaFrame.jsx';
import './ArchivalPlateCard.css';

/**
 * Museum plate card used in FeaturedCollections.
 * Combines a framed archival plate with mono metadata, title, Bangla subtitle, and summary.
 */
export default function ArchivalPlateCard({ plate, variant = 'standard', className = '' }) {
  return (
    <article
      className={`hb-plate-card hb-plate-card--${variant}${className ? ` ${className}` : ''}`}
    >
      <div className="hb-plate-card__media">
        <ArchivalMediaFrame
          src={plate.imageSrc}
          alt={plate.alt}
          aspectRatio={plate.aspectRatio}
          plateCode={`${plate.plateNumber} · ${plate.statusTag}`}
        />
      </div>

      <div className="hb-plate-card__body">
        <div className="hb-plate-card__meta">
          <span className="hb-eyebrow">{plate.category}</span>
          <span className="hb-mono hb-plate-card__code">{plate.plateNumber}</span>
        </div>

        <h3 className="hb-plate-card__title hb-h3">{plate.title}</h3>
        <p className="hb-plate-card__bn hb-bn-display" lang="bn">
          {plate.banglaTitle}
        </p>
        <p className="hb-plate-card__summary">{plate.summary}</p>

        <div className="hb-plate-card__footer">
          <span className="hb-mono">{plate.regionLabel}</span>
          <span className="hb-mono hb-plate-card__tag">{plate.statusTag}</span>
        </div>
      </div>
    </article>
  );
}
