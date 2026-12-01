import React, { useState } from 'react';
import { MapPin, CheckCircle2 } from 'lucide-react';
import { EIGHT_DIVISIONS } from '../../data/homepageData.js';
import './DivisionsPreview.css';

export default function DivisionsPreview() {
  const [activeDivision, setActiveDivision] = useState(EIGHT_DIVISIONS[0].name);

  return (
    <section id="divisions" className="section divisions-section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">8 Divisions • 64 Districts</span>
          <h2 className="section-title">Explore Bangladesh Division by Division</h2>
          <p className="section-subtitle">
            Every district is indexed across ten cultural, agricultural, culinary, and historical
            dimensions so no local story goes undocumented.
          </p>
        </div>

        <div className="divisions-grid">
          {EIGHT_DIVISIONS.map((division) => {
            const isSelected = activeDivision === division.name;
            return (
              <button
                key={division.name}
                type="button"
                className={`division-card ${isSelected ? 'is-active' : ''}`}
                onClick={() => setActiveDivision(division.name)}
              >
                <div className="division-card-head">
                  <span className="division-pin">
                    <MapPin size={18} />
                  </span>
                  <span className="division-count">{division.districtsCount} Districts</span>
                </div>

                <h3>{division.name}</h3>
                <p>{division.highlight}</p>

                <div className="division-status">
                  <CheckCircle2 size={15} />
                  <span>{isSelected ? 'Selected Division' : 'Click to Preview'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
