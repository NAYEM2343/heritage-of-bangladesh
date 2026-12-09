import { List, Map as MapIcon, X } from 'lucide-react';
import './DestinationsViewBar.css';

/**
 * Accessible Map / Index segmented switch and active geographic scope summary
 * shared across both /destinations views.
 */
export default function DestinationsViewBar({
  view,
  onChangeView,
  selectedDivision,
  selectedDistrict,
  onClearGeo,
  totalDestinations,
  destinationsStatus,
}) {
  let scopeLabel;
  if (selectedDistrict) {
    scopeLabel = selectedDivision
      ? `${selectedDistrict.name} District · ${selectedDivision.name} Division`
      : `${selectedDistrict.name} District`;
  } else if (selectedDivision) {
    scopeLabel = `${selectedDivision.name} Division`;
  } else if (destinationsStatus === 'ready' && typeof totalDestinations === 'number') {
    scopeLabel = `${totalDestinations} published destinations across Bangladesh`;
  } else if (destinationsStatus === 'error') {
    scopeLabel = 'Destinations directory unavailable';
  } else {
    scopeLabel = 'Loading destinations directory…';
  }

  return (
    <div className="dest-viewbar">
      <div className="dest-viewbar__inner">
        <div className="dest-viewbar__context">
          <p className="dest-viewbar__scope hb-mono">{scopeLabel}</p>
          {(selectedDivision || selectedDistrict) && onClearGeo ? (
            <button
              type="button"
              className="dest-viewbar__clear"
              onClick={onClearGeo}
            >
              <X size={14} aria-hidden="true" />
              <span>Clear geographic filter</span>
            </button>
          ) : null}
        </div>

        <div
          className="dest-viewbar__switch"
          role="group"
          aria-label="Destinations view mode"
        >
          <button
            type="button"
            className={`dest-viewbar__tab${
              view === 'map' ? ' dest-viewbar__tab--active' : ''
            }`}
            aria-pressed={view === 'map'}
            onClick={() => onChangeView('map')}
          >
            <MapIcon size={16} strokeWidth={1.7} aria-hidden="true" />
            <span>Map View</span>
          </button>

          <button
            type="button"
            className={`dest-viewbar__tab${
              view === 'index' ? ' dest-viewbar__tab--active' : ''
            }`}
            aria-pressed={view === 'index'}
            onClick={() => onChangeView('index')}
          >
            <List size={16} strokeWidth={1.7} aria-hidden="true" />
            <span>Index View</span>
          </button>
        </div>
      </div>
    </div>
  );
}
