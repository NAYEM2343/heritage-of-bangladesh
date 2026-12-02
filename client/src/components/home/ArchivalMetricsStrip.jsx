import { VERIFIED_METRICS } from '../../data/homepageData.js';
import './ArchivalMetricsStrip.css';

/**
 * Verified platform metrics band on Warm Parchment (#EDE6D8).
 * Reflects exact backend scope: 08 Divisions, 64 Districts, 10 Categories, 05 Seeded Records.
 */
export default function ArchivalMetricsStrip() {
  return (
    <section
      id="metrics"
      className="hb-metrics"
      aria-label="Verified platform archive scope"
    >
      <div className="hb-metrics__container">
        <ul className="hb-metrics__grid">
          {VERIFIED_METRICS.map((metric) => (
            <li className="hb-metrics__item" key={metric.id}>
              <span className="hb-mono hb-metrics__note">{metric.note}</span>
              <span className="hb-metrics__value">{metric.value}</span>
              <span className="hb-metrics__label">{metric.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
