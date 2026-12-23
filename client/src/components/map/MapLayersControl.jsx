import { useEffect, useRef, useState } from 'react';
import { Check, Layers, Map as MapIcon, Globe, X } from 'lucide-react';
import './MapLayersControl.css';

const LAYER_OPTIONS = [
  {
    id: 'heritage',
    label: 'Heritage Map',
    description: '64-district vector archive',
    Icon: MapIcon,
  },
  {
    id: 'google',
    label: 'Google Maps',
    description: 'Real geography + GeoJSON overlay',
    Icon: Globe,
  },
];

export default function MapLayersControl({
  activeLayer = 'heritage',
  onLayerChange,
  googleMapsConfigured = false,
  googleMapsError = '',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handlePointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  function handleSelect(layerId) {
    if (layerId === 'google' && !googleMapsConfigured) {
      onLayerChange?.('heritage');
      return;
    }
    onLayerChange?.(layerId);
    setIsOpen(false);
  }

  return (
    <div
      ref={rootRef}
      className="hb-map-layers"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      {isOpen ? (
        <div
          className="hb-map-layers__panel"
          role="dialog"
          aria-label="Map layer selection"
        >
          <div className="hb-map-layers__panel-head">
            <span className="hb-map-layers__panel-title">Map Layers</span>
            <button
              type="button"
              className="hb-map-layers__close"
              aria-label="Close layer menu"
              onClick={() => setIsOpen(false)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="hb-map-layers__list" role="radiogroup" aria-label="Available map layers">
            {LAYER_OPTIONS.map((option) => {
              const isSelected = activeLayer === option.id;
              const isGoogleUnavailable =
                option.id === 'google' && !googleMapsConfigured;
              const OptionIcon = option.Icon;

              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`hb-map-layers__option${
                    isSelected ? ' hb-map-layers__option--active' : ''
                  }${
                    isGoogleUnavailable ? ' hb-map-layers__option--disabled' : ''
                  }`}
                  onClick={() => handleSelect(option.id)}
                >
                  <span
                    className={`hb-map-layers__thumb hb-map-layers__thumb--${option.id}`}
                    aria-hidden="true"
                  >
                    <OptionIcon size={16} />
                  </span>
                  <span className="hb-map-layers__option-copy">
                    <span className="hb-map-layers__option-label">
                      {option.label}
                    </span>
                    <span className="hb-map-layers__option-desc">
                      {isGoogleUnavailable
                        ? 'Unavailable'
                        : option.description}
                    </span>
                  </span>
                  {isSelected ? (
                    <Check
                      size={15}
                      className="hb-map-layers__check"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {!googleMapsConfigured ? (
            <p className="hb-map-layers__notice" role="note">
              Google Maps is not configured yet. Showing Heritage Map.
            </p>
          ) : googleMapsError ? (
            <p className="hb-map-layers__notice hb-map-layers__notice--error" role="alert">
              {googleMapsError}
            </p>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        className={`hb-map-layers__trigger${
          isOpen ? ' hb-map-layers__trigger--open' : ''
        }`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Toggle map layers"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <svg
          className="hb-map-layers__preview"
          viewBox="0 0 68 68"
          aria-hidden="true"
          focusable="false"
        >
          <rect width="68" height="68" fill="var(--hb-map-land, #f3efe6)" />
          <path
            d="M0 18 L24 22 L38 6 L68 12"
            fill="none"
            stroke="var(--hb-map-border, #d6cfc2)"
            strokeWidth="2.5"
          />
          <path
            d="M0 44 L20 38 L42 52 L68 38"
            fill="none"
            stroke="var(--hb-map-visited, #98a090)"
            strokeWidth="3.5"
            opacity="0.7"
          />
          <path
            d="M16 0 L24 38 L14 68"
            fill="none"
            stroke="var(--hb-map-border, #d6cfc2)"
            strokeWidth="2"
          />
          <path
            d="M46 0 L42 52 L54 68"
            fill="none"
            stroke="var(--hb-map-outline, #4e534e)"
            strokeWidth="2.2"
            opacity="0.55"
          />
          <rect
            x="22"
            y="14"
            width="18"
            height="14"
            rx="4"
            fill="var(--hb-map-land-selected, #cdb797)"
            opacity="0.65"
          />
        </svg>
        <span className="hb-map-layers__scrim" aria-hidden="true" />
        <span className="hb-map-layers__trigger-label">
          <Layers size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>Layers</span>
        </span>
      </button>
    </div>
  );
}
