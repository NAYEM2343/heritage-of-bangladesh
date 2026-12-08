import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import './DistrictInfoPanel.css';

/**
 * Shows the selected district and its published heritage records.
 * Heritage images are intentionally not rendered in Phase 1: the referenced
 * files are not yet present in client/public/images/heritage.
 */
export default function DistrictInfoPanel({
  district,
  records,
  heritageStatus,
  heritageError,
  onRetryHeritage,
}) {
  let content;

  if (!district) {
    content = (
      <p className="dest-panel__empty">
        Select a district on the map to see its details, heritage records, and destinations.
      </p>
    );
  } else {
    let heritage;
    if (heritageStatus === 'loading') {
      heritage = (
        <p className="dest-panel__state" role="status">
          Loading heritage records…
        </p>
      );
    } else if (heritageStatus === 'error') {
      heritage = (
        <div className="dest-panel__state" role="alert">
          <p>{heritageError || 'Heritage records could not be loaded.'}</p>
          <button type="button" className="dest-panel__retry" onClick={onRetryHeritage}>
            Try again
          </button>
        </div>
      );
    } else if (records.length === 0) {
      heritage = (
        <p className="dest-panel__state">
          No published heritage records are available for this district yet.
        </p>
      );
    } else {
      heritage = (
        <ul className="dest-panel__records">
          {records.map((record) => (
            <li key={record.id} className="dest-panel__record">
              <h4 className="dest-panel__record-title">{record.title}</h4>
              {record.summary ? (
                <p className="dest-panel__record-summary">{record.summary}</p>
              ) : null}
              <Link className="dest-panel__record-link" to={`/heritage/${record.id}`}>
                View record
                <span className="dest-sr-only"> for {record.title}</span>
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      );
    }

    content = (
      <>
        <h2 id="dest-panel-title" className="dest-panel__title">
          {district.name}
        </h2>
        {district.divisionName ? (
          <p className="dest-panel__division">{district.divisionName} Division</p>
        ) : null}
        {district.overview ? (
          <p className="dest-panel__overview">{district.overview}</p>
        ) : null}
        <h3 className="dest-panel__subtitle">Heritage records</h3>
        {heritage}
        <h3 className="dest-panel__subtitle dest-panel__subtitle--spaced">
          Tourism destinations
        </h3>
        <p className="dest-panel__state">
          No tourism destinations with verified map coordinates are available for this district yet.
        </p>
      </>
    );
  }

  return (
    <aside
      id="destination-district-panel"
      className="dest-panel"
      aria-label="Selected district information"
      aria-live="polite"
    >
      {content}
    </aside>
  );
}
