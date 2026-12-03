import { MapPin } from 'lucide-react';
import './DestinationsMapStage.css';

/**
 * Placeholder for the future interactive district map.
 * Intentionally draws NO boundaries, pins or geographic shapes.
 */
export default function DestinationsMapStage({ selectedDistrictName = null }) {
  return (
    <section className="dest-map-stage" aria-labelledby="dest-map-stage-title">
      <div className="dest-map-stage__frame">
        <MapPin className="dest-map-stage__icon" aria-hidden="true" size={28} />
        <p className="dest-map-stage__badge">In preparation</p>
        <h2 id="dest-map-stage-title" className="dest-map-stage__title">
          Interactive Bangladesh district map
        </h2>
        <p className="dest-map-stage__text">
          The interactive map is being prepared. In the meantime, browse every
          district below.
        </p>
        {selectedDistrictName ? (
          <p className="dest-map-stage__selected" aria-live="polite">
            Selected district: <strong>{selectedDistrictName}</strong>
          </p>
        ) : null}
      </div>
    </section>
  );
}
