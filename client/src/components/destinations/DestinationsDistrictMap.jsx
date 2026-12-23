import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import MapLayersControl from '../map/MapLayersControl.jsx';
import GoogleMapsOverlayLayer from '../map/GoogleMapsOverlayLayer.jsx';
import './DestinationsDistrictMap.css';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

const EXPECTED_DISTRICT_COUNT = 64;
const FEATURE_CODE_PROP = 'adm2_pcode';
const FEATURE_NAME_PROP = 'adm2_name';
const MAPPING_CODE_KEY = 'GeoJSONCode';
const MAPPING_ID_KEY = 'DatabaseID';
const MAPPING_NAME_KEY = 'DatabaseName';

const VIEW_WIDTH = 600;
const VIEW_PADDING = 28;
const MAX_REPORTED_PROBLEMS = 5;
const CLUSTER_THRESHOLD = 6.5;
const PIN_HIT_RADIUS = 6.5;
const MAX_ZOOM_FACTOR = 4;
const MIN_ZOOM_FACTOR = 1;
const CONTEXT_PADDING_FACTOR = 1.9;
const ZOOM_DURATION_MS = 380;
const DRAG_THRESHOLD_PX = 5;

const assetUrl = (file) => `${import.meta.env.BASE_URL ?? '/'}geo/${file}`;
const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

class MapDataError extends Error {}

function failWith(problems, label) {
  const shown = problems.slice(0, MAX_REPORTED_PROBLEMS).join(' ');
  const extra = problems.length - MAX_REPORTED_PROBLEMS;
  throw new MapDataError(
    `${label} failed validation. ${shown}${extra > 0 ? ` (+${extra} more problems)` : ''}`
  );
}

const sample = (items) => {
  const list = [...items];
  return `${list.slice(0, 5).join(', ')}${list.length > 5 ? ', …' : ''}`;
};

function validateGeoJson(geojson) {
  if (geojson?.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) {
    throw new MapDataError('District boundary data is not a valid FeatureCollection.');
  }
  const problems = [];
  const { features } = geojson;
  if (features.length !== EXPECTED_DISTRICT_COUNT) {
    problems.push(`Expected exactly ${EXPECTED_DISTRICT_COUNT} district features but found ${features.length}.`);
  }
  const seen = new Set();
  const duplicates = new Set();
  let emptyCodes = 0;
  let badGeometry = 0;
  features.forEach((feature) => {
    const code = feature?.properties?.[FEATURE_CODE_PROP];
    if (!isNonEmptyString(code)) emptyCodes += 1;
    else if (seen.has(code)) duplicates.add(code);
    else seen.add(code);
    const type = feature?.geometry?.type;
    if (type !== 'MultiPolygon' && type !== 'Polygon') badGeometry += 1;
  });
  if (emptyCodes > 0) problems.push(`${emptyCodes} feature(s) have an empty or missing ${FEATURE_CODE_PROP}.`);
  if (duplicates.size > 0) problems.push(`Duplicate ${FEATURE_CODE_PROP} values: ${sample(duplicates)}.`);
  if (badGeometry > 0) problems.push(`${badGeometry} feature(s) do not have Polygon or MultiPolygon geometry.`);
  if (problems.length) failWith(problems, 'District boundary data');
  return features;
}

function toMappingEntries(raw) {
  if (Array.isArray(raw)) return raw;
  for (const key of ['mapping', 'mappings', 'districts', 'data']) {
    if (Array.isArray(raw?.[key])) return raw[key];
  }
  throw new MapDataError('district-mapping.json does not contain a list of entries.');
}

function validateMapping(raw) {
  const entries = toMappingEntries(raw);
  const problems = [];
  if (entries.length !== EXPECTED_DISTRICT_COUNT) {
    problems.push(`Expected exactly ${EXPECTED_DISTRICT_COUNT} mapping entries but found ${entries.length}.`);
  }
  const index = new Map();
  const duplicateCodes = new Set();
  const usedIds = new Set();
  const duplicateIds = new Set();
  let badCodes = 0;
  let badIds = 0;
  let badNames = 0;
  entries.forEach((entry) => {
    const code = entry?.[MAPPING_CODE_KEY];
    const id = entry?.[MAPPING_ID_KEY];
    const name = entry?.[MAPPING_NAME_KEY];
    const codeOk = isNonEmptyString(code);
    const idOk = Number.isInteger(id) && id > 0;
    const nameOk = isNonEmptyString(name);
    if (!codeOk) badCodes += 1;
    if (!idOk) badIds += 1;
    if (!nameOk) badNames += 1;
    if (codeOk && index.has(code)) duplicateCodes.add(code);
    if (idOk) {
      if (usedIds.has(id)) duplicateIds.add(id);
      usedIds.add(id);
    }
    if (codeOk && idOk && nameOk && !index.has(code)) {
      index.set(code, { ...entry, id, name, geojsonCode: code });
    }
  });
  if (badCodes > 0) problems.push(`${badCodes} mapping entr(ies) have an empty or missing ${MAPPING_CODE_KEY}.`);
  if (badIds > 0) problems.push(`${badIds} mapping entr(ies) have a ${MAPPING_ID_KEY} that is not a positive integer.`);
  if (badNames > 0) problems.push(`${badNames} mapping entr(ies) have an empty or missing ${MAPPING_NAME_KEY}.`);
  if (duplicateCodes.size > 0) problems.push(`Duplicate ${MAPPING_CODE_KEY} values: ${sample(duplicateCodes)}.`);
  if (duplicateIds.size > 0) problems.push(`Duplicate ${MAPPING_ID_KEY} values: ${sample(duplicateIds)}.`);
  if (problems.length) failWith(problems, 'District mapping');
  return index;
}

function validateCodeSetsMatch(features, mappingIndex) {
  const geoCodes = new Set(features.map((f) => f.properties[FEATURE_CODE_PROP]));
  const missingFromMapping = [...geoCodes].filter((c) => !mappingIndex.has(c));
  const missingFromGeoJson = [...mappingIndex.keys()].filter((c) => !geoCodes.has(c));
  const problems = [];
  if (missingFromMapping.length) {
    problems.push(`${missingFromMapping.length} boundary code(s) have no mapping entry: ${sample(missingFromMapping)}.`);
  }
  if (missingFromGeoJson.length) {
    problems.push(`${missingFromGeoJson.length} mapping code(s) have no boundary feature: ${sample(missingFromGeoJson)}.`);
  }
  if (problems.length) failWith(problems, 'Boundary and mapping code comparison');
}

const mercatorX = (lon) => (lon * Math.PI) / 180;
const mercatorY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const polygonsOf = (geometry) =>
  geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates];

function buildGeometry(features) {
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
    throw new MapDataError('District boundary data contains no usable coordinates.');
  }

  const scale = (VIEW_WIDTH - 2 * VIEW_PADDING) / (maxX - minX);
  const height = (maxY - minY) * scale + 2 * VIEW_PADDING;
  const project = ([lon, lat]) => [
    (mercatorX(lon) - minX) * scale + VIEW_PADDING,
    (maxY - mercatorY(lat)) * scale + VIEW_PADDING,
  ];

  const boundsByCode = new Map();
  const centroidsByCode = new Map();
  const paths = prepared.map(({ feature, polygons }) => {
    const code = feature.properties[FEATURE_CODE_PROP];
    let fMinX = Infinity;
    let fMaxX = -Infinity;
    let fMinY = Infinity;
    let fMaxY = -Infinity;
    const d = polygons
      .map((rings) =>
        rings
          .map(
            (ring) =>
              ring
                .map((coord, i) => {
                  const [x, y] = project(coord);
                  if (x < fMinX) fMinX = x;
                  if (x > fMaxX) fMaxX = x;
                  if (y < fMinY) fMinY = y;
                  if (y > fMaxY) fMaxY = y;
                  return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
                })
                .join('') + 'Z'
          )
          .join('')
      )
      .join('');

    if (Number.isFinite(fMinX) && Number.isFinite(fMinY)) {
      boundsByCode.set(code, { minX: fMinX, maxX: fMaxX, minY: fMinY, maxY: fMaxY });
      centroidsByCode.set(code, { cx: (fMinX + fMaxX) / 2, cy: (fMinY + fMaxY) / 2 });
    }

    return {
      code,
      geoName: feature.properties?.[FEATURE_NAME_PROP] ?? '',
      d,
    };
  });

  const viewHeight = Number(height.toFixed(2));
  return {
    paths,
    boundsByCode,
    centroidsByCode,
    project,
    viewHeight,
    viewBox: `0 0 ${VIEW_WIDTH} ${viewHeight}`,
  };
}

function clampViewBox(box, viewHeight) {
  const aspect = VIEW_WIDTH / viewHeight;
  const maxW = VIEW_WIDTH / MIN_ZOOM_FACTOR;
  const minW = VIEW_WIDTH / MAX_ZOOM_FACTOR;
  const width = Math.max(minW, Math.min(maxW, box.width));
  const height = width / aspect;
  const x = Math.max(0, Math.min(VIEW_WIDTH - width, box.x));
  const y = Math.max(0, Math.min(viewHeight - height, box.y));
  return { x, y, width, height };
}

function computeFocusViewBox(geometry, targetCodes) {
  if (!geometry) return { x: 0, y: 0, width: VIEW_WIDTH, height: 838.4 };
  const fullBox = { x: 0, y: 0, width: VIEW_WIDTH, height: geometry.viewHeight };
  if (!Array.isArray(targetCodes) || targetCodes.length === 0) return fullBox;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const code of targetCodes) {
    const b = geometry.boundsByCode?.get(code);
    if (!b) continue;
    if (b.minX < minX) minX = b.minX;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return fullBox;

  const aspect = VIEW_WIDTH / geometry.viewHeight;
  const bw = maxX - minX;
  const bh = maxY - minY;
  const minBoxW = VIEW_WIDTH / MAX_ZOOM_FACTOR;
  const minBoxH = geometry.viewHeight / MAX_ZOOM_FACTOR;
  const paddedW = Math.max(bw * CONTEXT_PADDING_FACTOR, minBoxW);
  const paddedH = Math.max(bh * CONTEXT_PADDING_FACTOR, minBoxH);
  const targetW = Math.max(paddedW, paddedH * aspect);
  const targetH = targetW / aspect;
  if (targetW >= VIEW_WIDTH * 0.92) return fullBox;

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return clampViewBox(
    { x: cx - targetW / 2, y: cy - targetH / 2, width: targetW, height: targetH },
    geometry.viewHeight
  );
}

function buildPinClusters(pins, viewHeight, pinScale = 1) {
  const threshold = CLUSTER_THRESHOLD * pinScale;
  const visited = new Array(pins.length).fill(false);
  const clusters = [];

  for (let i = 0; i < pins.length; i += 1) {
    if (visited[i]) continue;
    const queue = [pins[i]];
    visited[i] = true;
    const members = [];
    while (queue.length > 0) {
      const current = queue.shift();
      members.push(current);
      for (let j = 0; j < pins.length; j += 1) {
        if (visited[j]) continue;
        const dist = Math.hypot(current.cx - pins[j].cx, current.cy - pins[j].cy);
        if (dist <= threshold) {
          visited[j] = true;
          queue.push(pins[j]);
        }
      }
    }
    if (members.length === 1) {
      clusters.push({
        id: `pin-${members[0].destination.id}`,
        isCluster: false,
        anchorX: members[0].cx,
        anchorY: members[0].cy,
        radius: 0,
        items: [{ ...members[0], dx: members[0].cx, dy: members[0].cy }],
      });
      continue;
    }
    const anchorX = members.reduce((sum, p) => sum + p.cx, 0) / members.length;
    const anchorY = members.reduce((sum, p) => sum + p.cy, 0) / members.length;
    const minSpacing = 15 * pinScale;
    const radius = Math.max(18 * pinScale, (members.length * minSpacing) / (2 * Math.PI));
    const sorted = [...members].sort((a, b) => {
      const angA = Math.atan2(a.cy - anchorY, a.cx - anchorX);
      const angB = Math.atan2(b.cy - anchorY, b.cx - anchorX);
      if (Math.abs(angA - angB) > 0.001) return angA - angB;
      return a.destination.id - b.destination.id;
    });
    const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
    const edgePad = 16 * pinScale;
    const items = sorted.map((pin, idx) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * idx) / sorted.length;
      return {
        ...pin,
        dx: clamp(anchorX + radius * Math.cos(angle), edgePad, VIEW_WIDTH - edgePad),
        dy: clamp(anchorY + radius * Math.sin(angle), edgePad, viewHeight - edgePad),
      };
    });
    clusters.push({
      id: `cluster-${items.map((p) => p.destination.id).sort((a, b) => a - b).join('-')}`,
      isCluster: true,
      anchorX,
      anchorY,
      radius,
      items,
    });
  }
  return clusters;
}

function getDensityTier(count) {
  if (!count || count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  return 3;
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status}).`);
  return response.json();
}

const District = memo(function District({
  path,
  record,
  tier,
  isSelected,
  isDivisionHighlighted,
  isSearchMatch,
  isDimmed,
  onSelect,
  onDoubleClickCode,
  onHover,
  onFocusCode,
}) {
  const classes = [
    'ddm__district',
    `ddm__district--tier-${tier}`,
    isSelected ? 'ddm__district--selected' : '',
    isDivisionHighlighted ? 'ddm__district--div-highlight' : '',
    isSearchMatch ? 'ddm__district--search-match' : '',
    isDimmed ? 'ddm__district--dimmed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <path
      className={classes}
      d={path.d}
      fillRule="evenodd"
      role="button"
      tabIndex={0}
      aria-label={record.name}
      aria-pressed={isSelected}
      onClick={(event) => onSelect(record, event)}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onDoubleClickCode(path.code);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(record, event);
        }
      }}
      onMouseEnter={() => onHover(path.code)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onFocusCode(path.code)}
      onBlur={() => onFocusCode(null)}
    >
      <title>{record.name}</title>
    </path>
  );
});

const DestinationPin = memo(function DestinationPin({
  destination,
  cx,
  cy,
  pinScale = 1,
  isSelected,
  onSelect,
  onHover,
  onFocusPin,
}) {
  return (
    <g
      className={`ddm__pin-group${isSelected ? ' ddm__pin-group--selected' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={destination.name}
      aria-pressed={isSelected}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(destination);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          onSelect(destination);
        }
      }}
      onMouseEnter={() => onHover(destination.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onFocusPin(destination.id)}
      onBlur={() => onFocusPin(null)}
    >
      <circle className="ddm__pin-hit" cx={cx} cy={cy} r={PIN_HIT_RADIUS * pinScale * 1.2} />
      {isSelected ? (
        <circle className="ddm__pin-ring" cx={cx} cy={cy} r={7.5 * pinScale} aria-hidden="true" />
      ) : null}
      <circle
        className={`ddm__pin${isSelected ? ' ddm__pin--selected' : ''}`}
        cx={cx}
        cy={cy}
        r={(isSelected ? 5 : 3.8) * pinScale}
      />
      <title>{destination.name}</title>
    </g>
  );
});

export default function DestinationsDistrictMap({
  selectedDistrictId = null,
  zoomDistrictIds = null,
  hoveredDivisionDistrictIds = null,
  searchMatchedDistrictIds = null,
  districtStats = null,
  onDistrictSelect,
  destinations = [],
  selectedDestinationId = null,
  onDestinationSelect,
  geojsonUrl = assetUrl('bangladesh-districts.geojson'),
  mappingUrl = assetUrl('district-mapping.json'),
}) {
  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, startBox: null });
  const currentBoxRef = useRef(null);
  const initializedGeoRef = useRef(null);
  const rafRef = useRef(null);

  const [state, setState] = useState({
    status: 'loading',
    geometry: null,
    mapping: null,
    error: null,
  });
  const [hoveredCode, setHoveredCode] = useState(null);
  const [focusedCode, setFocusedCode] = useState(null);
  const [hoveredDestId, setHoveredDestId] = useState(null);
  const [focusedDestId, setFocusedDestId] = useState(null);
  const [hoveredClusterId, setHoveredClusterId] = useState(null);
  const [pinnedClusterId, setPinnedClusterId] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0, visible: false });
  const [animatedBox, setAnimatedBox] = useState(null);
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
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setPrefersReducedMotion(mq.matches);
    handleChange();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  useEffect(() => {
    setHoveredDestId(null);
    setFocusedDestId(null);
    setHoveredClusterId(null);
    setPinnedClusterId(null);
  }, [selectedDistrictId]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setState({ status: 'loading', geometry: null, mapping: null, error: null });

    Promise.all([fetchJson(geojsonUrl, signal), fetchJson(mappingUrl, signal)])
      .then(([geojson, rawMapping]) => {
        if (signal.aborted) return;
        const features = validateGeoJson(geojson);
        const mapping = validateMapping(rawMapping);
        validateCodeSetsMatch(features, mapping);
        setState({
          status: 'ready',
          geometry: buildGeometry(features),
          mapping,
          error: null,
        });
      })
      .catch((err) => {
        if (signal.aborted || err?.name === 'AbortError') return;
        setState({
          status: 'error',
          geometry: null,
          mapping: null,
          error: err?.message || 'Map data could not be loaded.',
        });
      });

    return () => controller.abort();
  }, [geojsonUrl, mappingUrl]);

  const { geometry, mapping } = state;

  const animateToBox = useCallback(
    (nextTarget) => {
      if (!geometry) return;
      const clamped = clampViewBox(nextTarget, geometry.viewHeight);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

      const startBox = currentBoxRef.current ?? clamped;
      const isSame =
        Math.abs(startBox.x - clamped.x) < 0.05 &&
        Math.abs(startBox.y - clamped.y) < 0.05 &&
        Math.abs(startBox.width - clamped.width) < 0.05 &&
        Math.abs(startBox.height - clamped.height) < 0.05;

      if (prefersReducedMotion || isSame) {
        currentBoxRef.current = clamped;
        setAnimatedBox(clamped);
        return;
      }

      const startTime = performance.now();
      const step = (now) => {
        const rawT = Math.min(1, (now - startTime) / ZOOM_DURATION_MS);
        const easeT = 1 - Math.pow(1 - rawT, 3);
        const frame = {
          x: startBox.x + (clamped.x - startBox.x) * easeT,
          y: startBox.y + (clamped.y - startBox.y) * easeT,
          width: startBox.width + (clamped.width - startBox.width) * easeT,
          height: startBox.height + (clamped.height - startBox.height) * easeT,
        };
        currentBoxRef.current = frame;
        setAnimatedBox(frame);
        if (rawT < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [geometry, prefersReducedMotion]
  );

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  const selectedCode = useMemo(() => {
    if (!mapping || selectedDistrictId === null || selectedDistrictId === undefined) return null;
    const id = Number(selectedDistrictId);
    for (const [code, record] of mapping) {
      if (record.id === id) return code;
    }
    return null;
  }, [mapping, selectedDistrictId]);

  const targetCodes = useMemo(() => {
    if (!mapping) return null;
    if (selectedCode) return [selectedCode];
    if (Array.isArray(zoomDistrictIds) && zoomDistrictIds.length > 0) {
      const idSet = new Set(zoomDistrictIds.map(Number));
      const codes = [];
      for (const [code, record] of mapping) {
        if (idSet.has(record.id)) codes.push(code);
      }
      return codes.length > 0 ? codes : null;
    }
    return null;
  }, [mapping, selectedCode, zoomDistrictIds]);

  const targetViewBox = useMemo(
    () => computeFocusViewBox(geometry, targetCodes),
    [geometry, targetCodes]
  );

  useEffect(() => {
    if (!geometry) return;
    if (initializedGeoRef.current !== geometry) {
      initializedGeoRef.current = geometry;
      currentBoxRef.current = targetViewBox;
      setAnimatedBox(targetViewBox);
      return;
    }
    animateToBox(targetViewBox);
  }, [geometry, targetViewBox, animateToBox]);

  const activeBox = animatedBox ?? targetViewBox;
  const zoomScale = geometry ? VIEW_WIDTH / activeBox.width : 1;
  const zoomPercent = Math.round(zoomScale * 100);
  const pinScale = Math.max(0.32, Math.min(1, 1 / zoomScale));

  const zoomBy = useCallback(
    (multiplier) => {
      if (!geometry || !currentBoxRef.current) return;
      const box = currentBoxRef.current;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      const nextW = box.width / multiplier;
      const aspect = VIEW_WIDTH / geometry.viewHeight;
      const nextH = nextW / aspect;
      animateToBox({ x: cx - nextW / 2, y: cy - nextH / 2, width: nextW, height: nextH });
    },
    [geometry, animateToBox]
  );

  const handleResetView = useCallback(() => {
    if (!geometry) return;
    animateToBox({ x: 0, y: 0, width: VIEW_WIDTH, height: geometry.viewHeight });
  }, [geometry, animateToBox]);

  const handleDoubleClickCode = useCallback(
    (code) => {
      if (!geometry) return;
      const focusBox = computeFocusViewBox(geometry, [code]);
      animateToBox(focusBox);
    },
    [geometry, animateToBox]
  );

  const handleStagePointerDown = (event) => {
    if (event.button !== 0 || !geometry || !currentBoxRef.current) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: event.clientX,
      startY: event.clientY,
      startBox: { ...currentBoxRef.current },
    };
  };

  const handleStagePointerMove = (event) => {
    const stage = stageRef.current;
    if (stage) {
      const rect = stage.getBoundingClientRect();
      const rawX = event.clientX - rect.left + 16;
      const rawY = event.clientY - rect.top - 12;
      const tooltipW = 228;
      const tooltipH = 128;
      const x = Math.max(12, Math.min(rect.width - tooltipW - 12, rawX));
      const y = Math.max(12, Math.min(rect.height - tooltipH - 12, rawY));
      setTooltipPos({ x, y, visible: true });
    }

    const drag = dragRef.current;
    if (!drag.active || !geometry || !svgRef.current) return;
    const dxPx = event.clientX - drag.startX;
    const dyPx = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dxPx, dyPx) < DRAG_THRESHOLD_PX) return;
    if (!drag.moved) {
      drag.moved = true;
      setIsDragging(true);
    }

    if (VIEW_WIDTH / drag.startBox.width <= 1.02) return;
    const svgRect = svgRef.current.getBoundingClientRect();
    const scaleX = drag.startBox.width / Math.max(1, svgRect.width);
    const scaleY = drag.startBox.height / Math.max(1, svgRect.height);
    const nextBox = clampViewBox(
      {
        x: drag.startBox.x - dxPx * scaleX,
        y: drag.startBox.y - dyPx * scaleY,
        width: drag.startBox.width,
        height: drag.startBox.height,
      },
      geometry.viewHeight
    );
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    currentBoxRef.current = nextBox;
    setAnimatedBox(nextBox);
  };

  const handleStagePointerUp = () => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (wasMoved) {
      setIsDragging(false);
      window.setTimeout(() => {
        dragRef.current.moved = false;
      }, 40);
    }
  };

  const handleWheel = (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    zoomBy(event.deltaY < 0 ? 1.28 : 1 / 1.28);
  };

  const mappablePins = useMemo(() => {
    if (!geometry || selectedDistrictId === null || selectedDistrictId === undefined) return [];
    const targetDistrictId = Number(selectedDistrictId);
    const list = [];
    for (const d of destinations) {
      if (d?.districtId !== undefined && d?.districtId !== null && Number(d.districtId) !== targetDistrictId) {
        continue;
      }
      if (
        typeof d?.latitude !== 'number' ||
        !Number.isFinite(d.latitude) ||
        typeof d?.longitude !== 'number' ||
        !Number.isFinite(d.longitude)
      ) {
        continue;
      }
      const [cx, cy] = geometry.project([d.longitude, d.latitude]);
      if (Number.isFinite(cx) && Number.isFinite(cy)) {
        list.push({ destination: d, cx, cy });
      }
    }
    const activeId = hoveredDestId ?? focusedDestId ?? selectedDestinationId;
    if (activeId !== null && activeId !== undefined) {
      list.sort((a, b) => (a.destination.id === activeId ? 1 : 0) - (b.destination.id === activeId ? 1 : 0));
    }
    return list;
  }, [geometry, destinations, selectedDistrictId, selectedDestinationId, hoveredDestId, focusedDestId]);

  const pinClusters = useMemo(() => {
    if (!geometry || mappablePins.length === 0) return [];
    return buildPinClusters(mappablePins, geometry.viewHeight, pinScale);
  }, [geometry, mappablePins, pinScale]);

  const focusedClusterId = useMemo(() => {
    if (focusedDestId === null || focusedDestId === undefined) return null;
    const hit = pinClusters.find((c) => c.isCluster && c.items.some((p) => p.destination.id === focusedDestId));
    return hit ? hit.id : null;
  }, [pinClusters, focusedDestId]);

  const expandedClusterId = hoveredClusterId ?? focusedClusterId ?? pinnedClusterId;

  if (state.status === 'loading') {
    return (
      <div className="ddm ddm__state" role="status">
        Loading 64-district heritage atlas…
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="ddm ddm__state" role="alert">
        <p>The district map could not be displayed.</p>
        <p className="ddm__detail">{state.error}</p>
      </div>
    );
  }

  const handleSelect = (record) => {
    if (dragRef.current.moved) return;
    setPinnedClusterId(null);
    setHoveredCode(null);
    setTooltipPos((prev) => ({ ...prev, visible: false }));
    onDistrictSelect?.(record);
  };

  const handlePinSelect = (destination) => onDestinationSelect?.(destination);

  const selectedDistrictName = selectedCode ? mapping.get(selectedCode)?.name ?? null : null;
  const hoveredRecord = hoveredCode && hoveredCode !== selectedCode ? mapping.get(hoveredCode) : null;
  const hoveredStats = hoveredRecord && districtStats ? districtStats.get(hoveredRecord.id) : null;

  const overlayCodes = [...new Set([selectedCode, focusedCode, hoveredCode].filter(Boolean))];
  const overlayPaths = geometry.paths.filter((p) => overlayCodes.includes(p.code));
  const selectedCentroid = selectedCode ? geometry.centroidsByCode?.get(selectedCode) : null;

  const orderedClusters = [...pinClusters].sort(
    (a, b) => (a.id === expandedClusterId ? 1 : 0) - (b.id === expandedClusterId ? 1 : 0)
  );

  const svgViewBox = `${activeBox.x.toFixed(2)} ${activeBox.y.toFixed(2)} ${activeBox.width.toFixed(2)} ${activeBox.height.toFixed(2)}`;
  const hasDivHover = Boolean(hoveredDivisionDistrictIds && hoveredDivisionDistrictIds.size > 0);
  const hasSearchFilter = Boolean(searchMatchedDistrictIds && searchMatchedDistrictIds.size > 0);

  return (
    <figure className="ddm">
      <div className="ddm__frame">
        <div className="ddm__toolbar" role="toolbar" aria-label="Map zoom controls">
          <span className="ddm__toolbar-label hb-mono">Atlas Controls</span>
          <div className="ddm__controls">
            <button
              type="button"
              className="ddm__ctrl-btn"
              aria-label="Zoom out"
              title="Zoom out"
              disabled={zoomScale <= MIN_ZOOM_FACTOR + 0.02}
              onClick={() => zoomBy(1 / 1.35)}
            >
              <Minus size={14} strokeWidth={2} />
            </button>
            <span className="ddm__zoom-pill hb-mono" aria-live="polite">
              {zoomPercent}%
            </span>
            <button
              type="button"
              className="ddm__ctrl-btn"
              aria-label="Zoom in"
              title="Zoom in"
              disabled={zoomScale >= MAX_ZOOM_FACTOR - 0.05}
              onClick={() => zoomBy(1.35)}
            >
              <Plus size={14} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="ddm__ctrl-btn ddm__ctrl-btn--reset"
              aria-label="Reset map zoom"
              title="Reset view"
              onClick={handleResetView}
            >
              <RotateCcw size={13} strokeWidth={2} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="hb-map-stage">
        {activeLayer === 'google' && GOOGLE_MAPS_API_KEY ? (
          <GoogleMapsOverlayLayer
            apiKey={GOOGLE_MAPS_API_KEY}
            geojsonUrl={geojsonUrl}
            mappingUrl={mappingUrl}
            selectedDistrictId={selectedDistrictId}
            onDistrictSelect={handleSelect}
            onError={handleGoogleMapsError}
          />
        ) : (
        <div
          ref={stageRef}
          className={`ddm__stage${zoomScale > 1.02 ? ' is-zoomed' : ''}${isDragging ? ' is-dragging' : ''}`}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onPointerLeave={() => {
            handleStagePointerUp();
            setHoveredCode(null);
            setTooltipPos((prev) => ({ ...prev, visible: false }));
          }}
          onWheel={handleWheel}
        >

        <svg
          ref={svgRef}
          className="ddm__svg"
          viewBox={svgViewBox}
          role="group"
          aria-label="Map of the 64 districts of Bangladesh"
          preserveAspectRatio="xMidYMid meet"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && expandedClusterId) {
              setPinnedClusterId(null);
              setHoveredClusterId(null);
            }
          }}
        >
          <defs>
            <pattern id="ddm-graticule" width="60" height="60" patternUnits="userSpaceOnUse">
              <path
                d="M 60 0 L 0 0 0 60"
                fill="none"
                stroke="rgba(217, 180, 106, 0.08)"
                strokeWidth="0.6"
              />
            </pattern>
            <filter id="ddm-gold-glow" x="-12%" y="-12%" width="124%" height="124%">
              <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor="#e5c77e" floodOpacity="0.45" />
            </filter>
          </defs>

          <rect
            x="0"
            y="0"
            width={VIEW_WIDTH}
            height={geometry.viewHeight}
            fill="url(#ddm-graticule)"
            pointerEvents="none"
          />

          <g className="ddm__districts">
            {geometry.paths.map((p) => {
              const record = mapping.get(p.code);
              const stats = districtStats?.get(record.id);
              const tier = getDensityTier(stats?.destinations ?? 0);
              const isSelected = p.code === selectedCode;
              const isDivHighlight = hasDivHover && hoveredDivisionDistrictIds.has(record.id);
              const isSearchMatch = hasSearchFilter && searchMatchedDistrictIds.has(record.id);
              const isDimmed =
                (!isSelected && hoveredCode !== null && hoveredCode !== p.code) ||
                (!isSelected && hasDivHover && !isDivHighlight) ||
                (!isSelected && hasSearchFilter && !isSearchMatch);

              return (
                <District
                  key={p.code}
                  path={p}
                  record={record}
                  tier={tier}
                  isSelected={isSelected}
                  isDivisionHighlighted={isDivHighlight}
                  isSearchMatch={isSearchMatch}
                  isDimmed={isDimmed}
                  onSelect={handleSelect}
                  onDoubleClickCode={handleDoubleClickCode}
                  onHover={setHoveredCode}
                  onFocusCode={setFocusedCode}
                />
              );
            })}
          </g>

          <g className="ddm__raised" aria-hidden="true" pointerEvents="none">
            {overlayPaths.map((p) => (
              <path
                key={p.code}
                d={p.d}
                fillRule="evenodd"
                filter={p.code === hoveredCode || p.code === selectedCode ? 'url(#ddm-gold-glow)' : undefined}
                className={
                  p.code === selectedCode
                    ? 'ddm__raised--selected'
                    : p.code === hoveredCode
                      ? 'ddm__raised--hover'
                      : 'ddm__raised--focus'
                }
              />
            ))}
          </g>

          {selectedCentroid ? (
            <g className="ddm__centroid" aria-hidden="true" pointerEvents="none">
              <circle
                className="ddm__pulse-ring"
                cx={selectedCentroid.cx}
                cy={selectedCentroid.cy}
                r={10 * pinScale}
              />
              <circle
                className="ddm__centroid-dot"
                cx={selectedCentroid.cx}
                cy={selectedCentroid.cy}
                r={3.2 * pinScale}
              />
            </g>
          ) : null}

          {orderedClusters.length > 0 ? (
            <g
              className="ddm__pins"
              role="group"
              aria-label={`Tourism destination pins in ${selectedDistrictName || 'selected district'}`}
            >
              {orderedClusters.map((cluster) => {
                if (!cluster.isCluster) {
                  const pin = cluster.items[0];
                  return (
                    <DestinationPin
                      key={pin.destination.id}
                      destination={pin.destination}
                      cx={pin.cx}
                      cy={pin.cy}
                      pinScale={pinScale}
                      isSelected={pin.destination.id === selectedDestinationId}
                      onSelect={handlePinSelect}
                      onHover={setHoveredDestId}
                      onFocusPin={setFocusedDestId}
                    />
                  );
                }
                const isExpanded = cluster.id === expandedClusterId;
                const hasSelectedPin = cluster.items.some((p) => p.destination.id === selectedDestinationId);
                return (
                  <g
                    key={cluster.id}
                    className={`ddm__cluster${isExpanded ? ' ddm__cluster--expanded' : ''}`}
                    onMouseEnter={() => setHoveredClusterId(cluster.id)}
                    onMouseLeave={() => {
                      setHoveredClusterId((prev) => (prev === cluster.id ? null : prev));
                      setHoveredDestId(null);
                    }}
                  >
                    {isExpanded ? (
                      <>
                        <circle
                          className="ddm__spider-backdrop"
                          cx={cluster.anchorX}
                          cy={cluster.anchorY}
                          r={cluster.radius + 12 * pinScale}
                          onClick={(event) => {
                            event.stopPropagation();
                            setPinnedClusterId(null);
                          }}
                        />
                        {cluster.items.map((pin) => (
                          <g key={`anchor-${pin.destination.id}`} aria-hidden="true">
                            <line className="ddm__pin-leader" x1={pin.cx} y1={pin.cy} x2={pin.dx} y2={pin.dy} />
                            <circle className="ddm__pin-anchor" cx={pin.cx} cy={pin.cy} r={1.8 * pinScale} />
                          </g>
                        ))}
                        {cluster.items.map((pin) => (
                          <DestinationPin
                            key={pin.destination.id}
                            destination={pin.destination}
                            cx={pin.dx}
                            cy={pin.dy}
                            pinScale={pinScale}
                            isSelected={pin.destination.id === selectedDestinationId}
                            onSelect={handlePinSelect}
                            onHover={setHoveredDestId}
                            onFocusPin={setFocusedDestId}
                          />
                        ))}
                      </>
                    ) : (
                      <>
                        {cluster.items.map((pin) => (
                          <DestinationPin
                            key={pin.destination.id}
                            destination={pin.destination}
                            cx={pin.cx}
                            cy={pin.cy}
                            pinScale={pinScale}
                            isSelected={pin.destination.id === selectedDestinationId}
                            onSelect={handlePinSelect}
                            onHover={setHoveredDestId}
                            onFocusPin={setFocusedDestId}
                          />
                        ))}
                        <g
                          className={`ddm__cluster-badge${hasSelectedPin ? ' ddm__cluster-badge--selected' : ''}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${cluster.items.length} nearby destinations in ${selectedDistrictName || 'district'}; activate to spread pins`}
                          aria-expanded={false}
                          onClick={(event) => {
                            event.stopPropagation();
                            setPinnedClusterId(cluster.id);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              event.stopPropagation();
                              setPinnedClusterId(cluster.id);
                            }
                          }}
                        >
                          <circle cx={cluster.anchorX} cy={cluster.anchorY} r={8.5 * pinScale} />
                          <text
                            x={cluster.anchorX}
                            y={cluster.anchorY}
                            dominantBaseline="central"
                            textAnchor="middle"
                            style={{ fontSize: `${(9 * pinScale).toFixed(2)}px` }}
                          >
                            {cluster.items.length}
                          </text>
                          <title>{`${cluster.items.length} destinations — hover or click to spread`}</title>
                        </g>
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          ) : null}
        </svg>

        {hoveredRecord && tooltipPos.visible && !isDragging ? (
          <div
            className="ddm__tooltip"
            style={{ transform: `translate3d(${tooltipPos.x}px, ${tooltipPos.y}px, 0)` }}
            aria-hidden="true"
          >
            {hoveredStats?.featuredImage ? (
              <img src={hoveredStats.featuredImage} alt="" className="ddm__tooltip-thumb" />
            ) : null}
            <div className="ddm__tooltip-body">
              <div className="ddm__tooltip-head">
                <span className="ddm__tooltip-title">{hoveredRecord.name}</span>
                {hoveredStats?.divisionName ? (
                  <span className="ddm__tooltip-div hb-mono">{hoveredStats.divisionName}</span>
                ) : null}
              </div>
              <p className="ddm__tooltip-stats hb-mono">
                {hoveredStats?.destinations ?? 0} destinations · {hoveredStats?.heritage ?? 0} records
              </p>
              <span className="ddm__tooltip-cta">Click to explore →</span>
            </div>
          </div>
        ) : null}
        </div>
        )}
        <MapLayersControl
          activeLayer={activeLayer}
          onLayerChange={handleLayerChange}
          googleMapsConfigured={Boolean(GOOGLE_MAPS_API_KEY)}
          googleMapsError={googleMapsError}
        />
        </div>
      </div>

      {selectedDistrictName && mappablePins.length > 0 ? (
        <p className="ddm__notice hb-mono">
          {mappablePins.length}{' '}
          {mappablePins.length === 1 ? 'verified destination pin' : 'verified destination pins'}
        </p>
      ) : null}
    </figure>
  );
}
