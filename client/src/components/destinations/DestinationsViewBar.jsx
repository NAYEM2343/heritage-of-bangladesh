import { List, Map as MapIcon, Search, X } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import './DestinationsViewBar.css';

export default function DestinationsViewBar({
  view,
  onChangeView,
  selectedDivision,
  selectedDistrict,
  onClearGeo,
  totalDestinations,
  activeDistrictsCount,
  totalDistrictsCount = 64,
  destinationsStatus,
  searchQuery = '',
  onSearchChange,
}) {
  const reduced = useReducedMotion();

  let scopeLabel;
  if (selectedDistrict) {
    scopeLabel = selectedDivision
      ? `${selectedDistrict.name} · ${selectedDivision.name}`
      : selectedDistrict.name;
  } else if (selectedDivision) {
    scopeLabel = `${selectedDivision.name} Division`;
  } else if (destinationsStatus === 'ready' && typeof totalDestinations === 'number') {
    const distPart =
      typeof activeDistrictsCount === 'number'
        ? ` · ${activeDistrictsCount}/${totalDistrictsCount} districts`
        : '';
    scopeLabel = `${totalDestinations} destinations${distPart}`;
  } else if (destinationsStatus === 'error') {
    scopeLabel = 'Destinations directory unavailable';
  } else {
    scopeLabel = 'Loading atlas…';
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
              <X size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>

        <div className="dest-viewbar__tools">
          {typeof onSearchChange === 'function' ? (
            <div className="dest-viewbar__search">
              <Search
                size={15}
                strokeWidth={1.8}
                className="dest-viewbar__search-icon"
                aria-hidden="true"
              />
              <input
                type="search"
                className="dest-viewbar__search-input"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search districts or destinations…"
                aria-label="Search districts or destinations"
                autoComplete="off"
              />
              {searchQuery ? (
                <button
                  type="button"
                  className="dest-viewbar__search-clear"
                  aria-label="Clear atlas search"
                  onClick={() => onSearchChange('')}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}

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
              {view === 'map' ? (
                <m.span
                  layoutId={reduced ? undefined : 'dest-view-pill'}
                  className="dest-viewbar__tab-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  aria-hidden="true"
                />
              ) : null}
              <MapIcon size={15} strokeWidth={1.75} aria-hidden="true" />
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
              {view === 'index' ? (
                <m.span
                  layoutId={reduced ? undefined : 'dest-view-pill'}
                  className="dest-viewbar__tab-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  aria-hidden="true"
                />
              ) : null}
              <List size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Index View</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
