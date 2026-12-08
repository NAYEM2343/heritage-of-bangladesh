import { useCallback, useState } from 'react';
import DestinationsDistrictMap from '../destinations/DestinationsDistrictMap.jsx';
import Button from '../ui/Button.jsx';
import './HeroFrontispiece.css';

/**
 * Editorial frontispiece featuring the 64-district Bangladesh SVG map
 * directly alongside the monograph title, sentence, and two primary routes.
 */
export default function HeroFrontispiece() {
  const [selectedDistrictId, setSelectedDistrictId] = useState(null);

  const handleDistrictSelect = useCallback((record) => {
    setSelectedDistrictId(record?.id ?? null);
  }, []);

  return (
    <section className="hb-hero-frontispiece" aria-labelledby="hero-frontispiece-title">
      <div className="hb-hero-frontispiece__container">
        <div className="hb-hero-frontispiece__grid">
          <div className="hb-hero-frontispiece__header">
            <h1 id="hero-frontispiece-title" className="hb-display hb-hero-frontispiece__title">
              The Living Monograph
            </h1>
            <p className="hb-lead hb-prose hb-hero-frontispiece__lead">
              A cultural and geographic reference archive documenting Bangladesh’s
              sixty-four historic districts, monuments, living traditions, and regional
              destinations.
            </p>
          </div>

          <div className="hb-hero-frontispiece__map">
            <div className="hb-hero-frontispiece__map-slot">
              <DestinationsDistrictMap
                selectedDistrictId={selectedDistrictId}
                onDistrictSelect={handleDistrictSelect}
              />
            </div>
          </div>

          <div className="hb-hero-frontispiece__actions">
            <Button variant="brand" to="/destinations" className="hb-hero-frontispiece__cta">
              Explore the map
            </Button>
            <Button variant="secondary" to="/explore" className="hb-hero-frontispiece__cta">
              Browse the archive
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
