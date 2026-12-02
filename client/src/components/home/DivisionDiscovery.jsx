import { useRef } from 'react';
import { DIVISIONS_DATA } from '../../data/homepageData.js';
import IndexRow from '../ui/IndexRow.jsx';
import './DivisionDiscovery.css';

/**
 * Interactive 8-division discovery band on Warm Parchment (#EDE6D8).
 * Desktop: 5/7 split with sticky left tablist and right district index panel.
 * Mobile: horizontally scrollable tab strip with >= 44px tap height.
 */
export default function DivisionDiscovery({ activeDivisionId, onSelectDivision }) {
  const tabRefs = useRef([]);

  const activeIndex = Math.max(
    0,
    DIVISIONS_DATA.findIndex((division) => division.id === activeDivisionId)
  );
  const activeDivision = DIVISIONS_DATA[activeIndex] || DIVISIONS_DATA[0];

  const handleKeyDown = (event, index) => {
    let nextIndex = null;

    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % DIVISIONS_DATA.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + DIVISIONS_DATA.length) % DIVISIONS_DATA.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = DIVISIONS_DATA.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetDivision = DIVISIONS_DATA[nextIndex];
      onSelectDivision(targetDivision.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <section
      id="divisions"
      className="hb-divisions"
      aria-labelledby="divisions-heading"
    >
      <div className="hb-divisions__container">
        <div className="hb-divisions__grid">
          <div className="hb-divisions__sidebar">
            <div className="hb-divisions__sticky">
              <p className="hb-mono hb-divisions__eyebrow">
                REGIONAL INDEX · 8 DIVISIONS · 64 DISTRICTS
              </p>
              <h2 id="divisions-heading" className="hb-h1 hb-divisions__title">
                Explore by Division
              </h2>
              <p className="hb-divisions__intro hb-prose">
                Select one of Bangladesh’s eight administrative divisions to
                inspect representative districts prepared for the regional
                heritage catalog.
              </p>

              <div
                className="hb-divisions__tablist"
                role="tablist"
                aria-label="Administrative divisions of Bangladesh"
              >
                {DIVISIONS_DATA.map((division, index) => {
                  const isSelected = division.id === activeDivision.id;
                  return (
                    <button
                      key={division.id}
                      ref={(el) => {
                        tabRefs.current[index] = el;
                      }}
                      id={`division-tab-${division.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      aria-controls="division-tabpanel"
                      tabIndex={isSelected ? 0 : -1}
                      className={`hb-divisions__tab${
                        isSelected ? ' hb-divisions__tab--active' : ''
                      }`}
                      onClick={() => onSelectDivision(division.id)}
                      onKeyDown={(event) => handleKeyDown(event, index)}
                    >
                      <span className="hb-divisions__tab-name">
                        {division.name}
                      </span>
                      <span className="hb-divisions__tab-bn hb-bn" lang="bn">
                        {division.banglaName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="hb-divisions__panel-wrap">
            <div
              id="division-tabpanel"
              role="tabpanel"
              aria-labelledby={`division-tab-${activeDivision.id}`}
              className="hb-divisions__panel"
            >
              <div className="hb-divisions__panel-header">
                <div className="hb-divisions__panel-meta">
                  <span className="hb-mono hb-divisions__panel-eyebrow">
                    DIVISION ARCHIVE · {activeDivision.subtitle}
                  </span>
                </div>

                <div className="hb-divisions__panel-titles">
                  <h3 className="hb-h2 hb-divisions__panel-title">
                    {activeDivision.name} Division
                  </h3>
                  <p className="hb-divisions__panel-bn hb-bn-display" lang="bn">
                    {activeDivision.banglaName}
                  </p>
                </div>

                <p className="hb-divisions__panel-overview hb-prose">
                  {activeDivision.overview}
                </p>
              </div>

              <div className="hb-divisions__list-header">
                <span className="hb-mono hb-divisions__list-label">
                  REPRESENTATIVE DISTRICTS
                </span>
                <span className="hb-mono hb-divisions__list-label">
                  ARCHIVE STATUS
                </span>
              </div>

              <ul className="hb-divisions__list">
                {activeDivision.districts.map((district) => (
                  <IndexRow key={district.name} district={district} />
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
