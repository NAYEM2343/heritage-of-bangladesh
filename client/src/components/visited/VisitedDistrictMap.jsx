import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import MapLayersControl from '../map/MapLayersControl.jsx';
import GoogleMapsOverlayLayer from '../map/GoogleMapsOverlayLayer.jsx';
import './VisitedDistrictMap.css';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

const EXPECTED_DISTRICT_COUNT = 64;
const FEATURE_CODE_PROP = 'adm2_pcode';
const MAPPING_CODE_KEY = 'GeoJSONCode';
const MAPPING_ID_KEY = 'DatabaseID';
const MAPPING_NAME_KEY = 'DatabaseName';
const VIEW_WIDTH = 600;
const VIEW_PADDING = 12;

const assetUrl = (file) => `${import.meta.env.BASE_URL ?? '/'}geo/${file}`;

const mercatorX = (lon) => (lon * Math.PI) / 180;
const mercatorY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const polygonsOf = (geometry) =>
  geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates];

function buildMapGeometry(features) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const prepared = features.map((feature) => {
    const polygons = polygonsOf(feature.geometry);
    polygons.forEach((rings) =>
      rings.forEach((ring) =>
        ring.forEach(([lon, lat]) => {
          const x = mercatorX(lon);
          const y = mercatorY(lat);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        })
      )
    );
    return { feature, polygons };
  });

  if (!Number.isFinite(minX) || !Number.isFinite(minY) || maxX <= minX) {
    throw new Error('District boundary data contains no usable coordinates.');
  }

  const scale = (VIEW_WIDTH - 2 * VIEW_PADDING) / (maxX - minX);
  const height = (maxY - minY) * scale + 2 * VIEW_PADDING;
  const project = ([lon, lat]) => [
    (mercatorX(lon) - minX) * scale + VIEW_PADDING,
    (maxY - mercatorY(lat)) * scale + VIEW_PADDING,
  ];

  const paths = prepared.map(({ feature, polygons }) => {
    const d = polygons
      .map((rings) =>
        rings
          .map(
            (ring) =>
              ring
                .map((coord, i) => {
                  const [x, y] = project(coord);
                  return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
                })
                .join('') + 'Z'
          )
          .join('')
      )
      .join('');

    return {
      code: feature.properties[FEATURE_CODE_PROP],
      d,
    };
  });

  return {
    paths,
    viewBox: `0 0 ${VIEW_WIDTH} ${Number(height.toFixed(2))}`,
  };
}

function validateGeoData(geojson, rawMapping) {
  if (geojson?.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) {
    throw new Error('District boundary data is invalid.');
  }
  if (geojson.features.length !== EXPECTED_DISTRICT_COUNT) {
    throw new Error(`Expected ${EXPECTED_DISTRICT_COUNT} district boundaries.`);
  }
  const entries = Array.isArray(rawMapping) ? rawMapping : [];
  if (entries.length !== EXPECTED_DISTRICT_COUNT) {
    throw new Error(`Expected ${EXPECTED_DISTRICT_COUNT} district mappings.`);
  }
  const mapping = new Map();
  for (const entry of entries) {
    const code = entry?.[MAPPING_CODE_KEY];
    const id = entry?.[MAPPING_ID_KEY];
    const name = entry?.[MAPPING_NAME_KEY];
    if (typeof code === 'string' && code.trim() && Number.isInteger(id) && id > 0 && name) {
      mapping.set(code, { id, name, geoDivision: entry.GeoDivision || '' });
    }
  }
  if (mapping.size !== EXPECTED_DISTRICT_COUNT) {
    throw new Error('District mapping failed validation.');
  }
  return { features: geojson.features, mapping };
}

const DistrictShape = memo(function DistrictShape({
  path,
  record,
  isVisited,
  isSelected,
  isDimmed,
  onSelect,
  onHover,
  onFocusCode,
}) {
  const classNames = ['hb-vmap__district'];
  if (isVisited) classNames.push('hb-vmap__district--visited');
  if (isSelected) classNames.push('hb-vmap__district--selected');
  if (isDimmed) classNames.push('hb-vmap__district--dimmed');

  const statusText = isVisited ? 'Visited' : 'Not yet visited';

  return (
    <path
      className={classNames.join(' ')}
      d={path.d}
      fillRule="evenodd"
      role="button"
      tabIndex={0}
      aria-label={`${record.name} — ${statusText}`}
      aria-pressed={isSelected}
      onClick={() => onSelect(record.id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(record.id);
        }
      }}
      onMouseEnter={() => onHover(path.code)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onFocusCode(path.code)}
      onBlur={() => onFocusCode(null)}
    >
      <title>{`${record.name} (${statusText})`}</title>
    </path>
  );
});

export default function VisitedDistrictMap({
  visitedIds,
  selectedDistrictId = null,
  activeDivisionDistrictIds = null,
  onDistrictSelect,
}) {
  const [state, setState] = useState({
    status: 'loading',
    geometry: null,
    mapping: null,
    error: '',
  });
  const [activeLayer, setActiveLayer] = useState('heritage');
  const [googleMapsError, setGoogleMapsError] = useState('');

  const handleLayerChange = useCallback((nextLayer) => {
    setGoogleMapsError('');
    setActiveLayer(nextLayer);
  }, []);

  const handleGoogleMapsError = useCallback((message) => {
    setGoogleMapsError(message || 'Unable to load Google Maps layer.');
    setActiveLayer('heritage');
  }, []);
  const [hoveredCode, setHoveredCode] = useState(null);
  const [focusedCode, setFocusedCode] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch(assetUrl('bangladesh-districts.geojson'), { signal: controller.signal }).then((r) => {
        if (!r.ok) throw new Error(`Could not load district boundaries (${r.status}).`);
        return r.json();
      }),
      fetch(assetUrl('district-mapping.json'), { signal: controller.signal }).then((r) => {
        if (!r.ok) throw new Error(`Could not load district mapping (${r.status}).`);
        return r.json();
      }),
    ])
      .then(([geojson, rawMapping]) => {
        if (controller.signal.aborted) return;
        const { features, mapping } = validateGeoData(geojson, rawMapping);
        setState({
          status: 'ready',
          geometry: buildMapGeometry(features),
          mapping,
          error: '',
        });
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        setState({
          status: 'error',
          geometry: null,
          mapping: null,
          error: err?.message || 'Unable to display Bangladesh district map.',
        });
      });

    return () => controller.abort();
  }, []);

  const selectedCode = useMemo(() => {
    if (!state.mapping || selectedDistrictId === null || selectedDistrictId === undefined) {
      return null;
    }
    const targetId = Number(selectedDistrictId);
    for (const [code, record] of state.mapping) {
      if (record.id === targetId) return code;
    }
    return null;
  }, [state.mapping, selectedDistrictId]);

  if (state.status === 'loading') {
    return (
      <div className="hb-vmap__state" role="status">
        Loading 64-district map…
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="hb-vmap__state" role="alert">
        <p>{state.error}</p>
      </div>
    );
  }

  const { geometry, mapping } = state;
  const activeCode = hoveredCode ?? focusedCode ?? selectedCode;
  const activeRecord = activeCode ? mapping.get(activeCode) : null;
  const activeVisited = activeRecord ? visitedIds.has(activeRecord.id) : false;

  const overlayCodes = [...new Set([selectedCode, focusedCode].filter(Boolean))];
  const overlayPaths = geometry.paths.filter((p) => overlayCodes.includes(p.code));

  return (
    <figure className="hb-vmap">
      <div className="hb-map-stage">
        {activeLayer === 'google' && GOOGLE_MAPS_API_KEY ? (
          <GoogleMapsOverlayLayer
            apiKey={GOOGLE_MAPS_API_KEY}
            geojsonUrl={assetUrl('bangladesh-districts.geojson')}
            mappingUrl={assetUrl('district-mapping.json')}
            selectedDistrictId={selectedDistrictId}
            visitedIds={visitedIds}
            onDistrictSelect={(record) => onDistrictSelect?.(record.id)}
            onError={handleGoogleMapsError}
          />
        ) : (
          <svg
            className="hb-vmap__svg"
            viewBox={geometry.viewBox}
            role="group"
            aria-label="Interactive visited districts map of Bangladesh"
            preserveAspectRatio="xMidYMid meet"
          >
        <g>
          {geometry.paths.map((path) => {
            const record = mapping.get(path.code);
            if (!record) return null;
            const isVisited = visitedIds.has(record.id);
            const isSelected = path.code === selectedCode;
            const isDimmed =
              activeDivisionDistrictIds !== null &&
              !activeDivisionDistrictIds.has(record.id) &&
              !isSelected;
            return (
              <DistrictShape
                key={path.code}
                path={path}
                record={record}
                isVisited={isVisited}
                isSelected={isSelected}
                isDimmed={isDimmed}
                onSelect={onDistrictSelect}
                onHover={setHoveredCode}
                onFocusCode={setFocusedCode}
              />
            );
          })}
        </g>

        <g className="hb-vmap__raised" aria-hidden="true" pointerEvents="none">
          {overlayPaths.map((path) => (
            <path
              key={path.code}
              d={path.d}
              fillRule="evenodd"
              className={
                path.code === selectedCode
                  ? 'hb-vmap__raised--selected'
                  : 'hb-vmap__raised--focus'
              }
            />
          ))}
        </g>
          </svg>
        )}
        <MapLayersControl
          activeLayer={activeLayer}
          onLayerChange={handleLayerChange}
          googleMapsConfigured={Boolean(GOOGLE_MAPS_API_KEY)}
          googleMapsError={googleMapsError}
        />
      </div>

      <figcaption className="hb-vmap__caption" aria-live="polite">
        {activeRecord
          ? `${activeRecord.name} — ${activeVisited ? 'Visited' : 'Not yet visited'}`
          : 'Select any district on the map'}
      </figcaption>

      <div className="hb-vmap__legend" aria-label="Map legend">
        <span className="hb-vmap__legend-item">
          <span className="hb-vmap__swatch hb-vmap__swatch--visited" aria-hidden="true" />
          Visited
        </span>
        <span className="hb-vmap__legend-item">
          <span className="hb-vmap__swatch hb-vmap__swatch--unvisited" aria-hidden="true" />
          Not yet visited
        </span>
        <span className="hb-vmap__legend-item">
          <span className="hb-vmap__swatch hb-vmap__swatch--selected" aria-hidden="true" />
          Selected
        </span>
      </div>
    </figure>
  );
}
