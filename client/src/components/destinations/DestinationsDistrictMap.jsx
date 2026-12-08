import { memo, useEffect, useMemo, useState } from 'react';
import './DestinationsDistrictMap.css';

/* ==========================================================================
   DestinationsDistrictMap
   Renders the 64 real district boundaries as SVG. No dependencies.
   Strictly validates the GeoJSON and mapping before drawing anything.
   ========================================================================== */
const EXPECTED_DISTRICT_COUNT = 64;

const FEATURE_CODE_PROP = 'adm2_pcode';
const FEATURE_NAME_PROP = 'adm2_name';

const MAPPING_CODE_KEY = 'GeoJSONCode';
const MAPPING_ID_KEY = 'DatabaseID';
const MAPPING_NAME_KEY = 'DatabaseName';

const VIEW_WIDTH = 600;
const VIEW_PADDING = 12;
const MAX_REPORTED_PROBLEMS = 5;
const CLUSTER_THRESHOLD = 6.5;
const PIN_HIT_RADIUS = 6.5;

const assetUrl = (file) => `${import.meta.env.BASE_URL ?? '/'}geo/${file}`;

const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

class MapDataError extends Error {}

function failWith(problems, label) {
  const shown = problems.slice(0, MAX_REPORTED_PROBLEMS).join(' ');
  const extra = problems.length - MAX_REPORTED_PROBLEMS;
  throw new MapDataError(
    `${label} failed validation. ${shown}${extra > 0 ? ` (+${extra} more problems)` : ''}`,
  );
}

const sample = (items) => {
  const list = [...items];
  return `${list.slice(0, 5).join(', ')}${list.length > 5 ? ', …' : ''}`;
};

/* ---------- Validation ---------- */

function validateGeoJson(geojson) {
  if (geojson?.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) {
    throw new MapDataError('District boundary data is not a valid FeatureCollection.');
  }

  const problems = [];
  const { features } = geojson;

  if (features.length !== EXPECTED_DISTRICT_COUNT) {
    problems.push(
      `Expected exactly ${EXPECTED_DISTRICT_COUNT} district features but found ${features.length}.`,
    );
  }

  const seen = new Set();
  const duplicates = new Set();
  let emptyCodes = 0;
  let badGeometry = 0;

  features.forEach((feature) => {
    const code = feature?.properties?.[FEATURE_CODE_PROP];
    if (!isNonEmptyString(code)) {
      emptyCodes += 1;
    } else if (seen.has(code)) {
      duplicates.add(code);
    } else {
      seen.add(code);
    }
    const type = feature?.geometry?.type;
    if (type !== 'MultiPolygon' && type !== 'Polygon') badGeometry += 1;
  });

  if (emptyCodes > 0) {
    problems.push(`${emptyCodes} feature(s) have an empty or missing ${FEATURE_CODE_PROP}.`);
  }
  if (duplicates.size > 0) {
    problems.push(`Duplicate ${FEATURE_CODE_PROP} values: ${sample(duplicates)}.`);
  }
  if (badGeometry > 0) {
    problems.push(`${badGeometry} feature(s) do not have Polygon or MultiPolygon geometry.`);
  }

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
    problems.push(
      `Expected exactly ${EXPECTED_DISTRICT_COUNT} mapping entries but found ${entries.length}.`,
    );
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

    if (codeOk) {
      if (index.has(code)) duplicateCodes.add(code);
    }
    if (idOk) {
      if (usedIds.has(id)) duplicateIds.add(id);
      usedIds.add(id);
    }
    if (codeOk && idOk && nameOk && !index.has(code)) {
      index.set(code, { ...entry, id, name, geojsonCode: code });
    }
  });

  if (badCodes > 0) {
    problems.push(`${badCodes} mapping entr(ies) have an empty or missing ${MAPPING_CODE_KEY}.`);
  }
  if (badIds > 0) {
    problems.push(`${badIds} mapping entr(ies) have a ${MAPPING_ID_KEY} that is not a positive integer.`);
  }
  if (badNames > 0) {
    problems.push(`${badNames} mapping entr(ies) have an empty or missing ${MAPPING_NAME_KEY}.`);
  }
  if (duplicateCodes.size > 0) {
    problems.push(`Duplicate ${MAPPING_CODE_KEY} values: ${sample(duplicateCodes)}.`);
  }
  if (duplicateIds.size > 0) {
    problems.push(`Duplicate ${MAPPING_ID_KEY} values: ${sample(duplicateIds)}.`);
  }

  if (problems.length) failWith(problems, 'District mapping');
  return index;
}

function validateCodeSetsMatch(features, mappingIndex) {
  const geoCodes = new Set(features.map((f) => f.properties[FEATURE_CODE_PROP]));
  const missingFromMapping = [...geoCodes].filter((c) => !mappingIndex.has(c));
  const missingFromGeoJson = [...mappingIndex.keys()].filter((c) => !geoCodes.has(c));

  const problems = [];
  if (missingFromMapping.length) {
    problems.push(
      `${missingFromMapping.length} boundary code(s) have no mapping entry: ${sample(missingFromMapping)}.`,
    );
  }
  if (missingFromGeoJson.length) {
    problems.push(
      `${missingFromGeoJson.length} mapping code(s) have no boundary feature: ${sample(missingFromGeoJson)}.`,
    );
  }
  if (problems.length) failWith(problems, 'Boundary and mapping code comparison');
}

/* ---------- Projection (Mercator, fitted to the data) ---------- */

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
        }),
      ),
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
    (maxY - mercatorY(lat)) * scale + VIEW_PADDING, // SVG y points down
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
                .join('') + 'Z',
          )
          .join(''),
      )
      .join('');
    return {
      code: feature.properties[FEATURE_CODE_PROP],
      geoName: feature.properties?.[FEATURE_NAME_PROP] ?? '',
      d,
    };
  });

  return { paths, project, viewHeight: Number(height.toFixed(2)), viewBox: `0 0 ${VIEW_WIDTH} ${height.toFixed(2)}` };
}

/**
 * Group projected pins into connected spatial clusters when pins lie closer
 * than CLUSTER_THRESHOLD SVG units. Never alters true coordinates [cx, cy].
 */
function buildPinClusters(pins, viewHeight) {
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
        if (dist <= CLUSTER_THRESHOLD) {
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
    const minSpacing = 15;
    const radius = Math.max(18, (members.length * minSpacing) / (2 * Math.PI));

    const sorted = [...members].sort((a, b) => {
      const angA = Math.atan2(a.cy - anchorY, a.cx - anchorX);
      const angB = Math.atan2(b.cy - anchorY, b.cx - anchorX);
      if (Math.abs(angA - angB) > 0.001) return angA - angB;
      return a.destination.id - b.destination.id;
    });

    const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
    const items = sorted.map((pin, idx) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * idx) / sorted.length;
      const dx = clamp(anchorX + radius * Math.cos(angle), 16, VIEW_WIDTH - 16);
      const dy = clamp(anchorY + radius * Math.sin(angle), 16, viewHeight - 16);
      return { ...pin, dx, dy };
    });

    const clusterId = `cluster-${items.map((p) => p.destination.id).sort((a, b) => a - b).join('-')}`;
    clusters.push({
      id: clusterId,
      isCluster: true,
      anchorX,
      anchorY,
      radius,
      items,
    });
  }

  return clusters;
}

/* ---------- Loading ---------- */

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status}).`);
  return response.json();
}

/* ---------- Component ---------- */

const District = memo(function District({
  path,
  record,
  isSelected,
  onSelect,
  onHover,
  onFocusCode,
}) {
  return (
    <path
      className={`ddm__district${isSelected ? ' ddm__district--selected' : ''}`}
      d={path.d}
      fillRule="evenodd"
      role="button"
      tabIndex={0}
      aria-label={record.name}
      aria-pressed={isSelected}
      onClick={() => onSelect(record)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(record);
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
      <circle className="ddm__pin-hit" cx={cx} cy={cy} r={PIN_HIT_RADIUS} />
      {isSelected ? (
        <circle className="ddm__pin-ring" cx={cx} cy={cy} r={7.5} aria-hidden="true" />
      ) : null}
      <circle
        className={`ddm__pin${isSelected ? ' ddm__pin--selected' : ''}`}
        cx={cx}
        cy={cy}
        r={isSelected ? 5 : 3.8}
      />
      <title>{destination.name}</title>
    </g>
  );
});

export default function DestinationsDistrictMap({
  selectedDistrictId = null,
  onDistrictSelect,
  destinations = [],
  selectedDestinationId = null,
  onDestinationSelect,
  geojsonUrl = assetUrl('bangladesh-districts.geojson'),
  mappingUrl = assetUrl('district-mapping.json'),
}) {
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

  const selectedCode = useMemo(() => {
    if (!mapping || selectedDistrictId === null || selectedDistrictId === undefined) return null;
    const id = Number(selectedDistrictId);
    for (const [code, record] of mapping) {
      if (record.id === id) return code;
    }
    return null;
  }, [mapping, selectedDistrictId]);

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
      list.sort((a, b) => {
        const aActive = a.destination.id === activeId ? 1 : 0;
        const bActive = b.destination.id === activeId ? 1 : 0;
        return aActive - bActive;
      });
    }
    return list;
  }, [geometry, destinations, selectedDistrictId, selectedDestinationId, hoveredDestId, focusedDestId]);

  const pinClusters = useMemo(() => {
    if (!geometry || mappablePins.length === 0) return [];
    return buildPinClusters(mappablePins, geometry.viewHeight);
  }, [geometry, mappablePins]);

  const focusedClusterId = useMemo(() => {
    if (focusedDestId === null || focusedDestId === undefined) return null;
    const hit = pinClusters.find((c) => c.isCluster && c.items.some((p) => p.destination.id === focusedDestId));
    return hit ? hit.id : null;
  }, [pinClusters, focusedDestId]);

  const expandedClusterId = hoveredClusterId ?? focusedClusterId ?? pinnedClusterId;

  if (state.status === 'loading') {
    return (
      <div className="ddm ddm__state" role="status">
        Loading district map…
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
    setPinnedClusterId(null);
    onDistrictSelect?.(record);
  };
  const handlePinSelect = (destination) => onDestinationSelect?.(destination);

  const selectedDistrictName = selectedCode ? mapping.get(selectedCode)?.name ?? null : null;
  const previewCode = selectedCode ? null : hoveredCode ?? focusedCode;
  const previewDistrictName = previewCode ? mapping.get(previewCode)?.name ?? null : null;

  const activePinId = hoveredDestId ?? focusedDestId ?? selectedDestinationId;
  const activePin = activePinId !== null && activePinId !== undefined
    ? mappablePins.find((p) => p.destination.id === activePinId)?.destination ?? null
    : null;

  const captionText = activePin
    ? selectedDistrictName
      ? `${activePin.name} — ${selectedDistrictName}`
      : activePin.name
    : selectedDistrictName || previewDistrictName || 'Select a district on the map';

  const overlayCodes = [...new Set([selectedCode, focusedCode].filter(Boolean))];
  const overlayPaths = geometry.paths.filter((p) => overlayCodes.includes(p.code));

  // Render expanded cluster last so fanned pins stay above neighboring markers.
  const orderedClusters = [...pinClusters].sort((a, b) => {
    const aExp = a.id === expandedClusterId ? 1 : 0;
    const bExp = b.id === expandedClusterId ? 1 : 0;
    return aExp - bExp;
  });

  return (
    <figure className="ddm">
      <svg
        className="ddm__svg"
        viewBox={geometry.viewBox}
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
        <g className="ddm__districts">
          {geometry.paths.map((p) => (
            <District
              key={p.code}
              path={p}
              record={mapping.get(p.code)}
              isSelected={p.code === selectedCode}
              onSelect={handleSelect}
              onHover={setHoveredCode}
              onFocusCode={setFocusedCode}
            />
          ))}
        </g>

        {/* Raised outlines so a neighbour's border never covers them. */}
        <g className="ddm__raised" aria-hidden="true" pointerEvents="none">
          {overlayPaths.map((p) => (
            <path
              key={p.code}
              d={p.d}
              fillRule="evenodd"
              className={p.code === selectedCode ? 'ddm__raised--selected' : 'ddm__raised--focus'}
            />
          ))}
        </g>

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
                    isSelected={pin.destination.id === selectedDestinationId}
                    onSelect={handlePinSelect}
                    onHover={setHoveredDestId}
                    onFocusPin={setFocusedDestId}
                  />
                );
              }

              const isExpanded = cluster.id === expandedClusterId;
              const hasSelectedPin = cluster.items.some(
                (p) => p.destination.id === selectedDestinationId
              );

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
                        r={cluster.radius + 12}
                        onClick={(event) => {
                          event.stopPropagation();
                          setPinnedClusterId(null);
                        }}
                      />
                      {cluster.items.map((pin) => (
                        <g key={`anchor-${pin.destination.id}`} aria-hidden="true">
                          <line
                            className="ddm__pin-leader"
                            x1={pin.cx}
                            y1={pin.cy}
                            x2={pin.dx}
                            y2={pin.dy}
                          />
                          <circle className="ddm__pin-anchor" cx={pin.cx} cy={pin.cy} r={1.8} />
                        </g>
                      ))}
                      {cluster.items.map((pin) => (
                        <DestinationPin
                          key={pin.destination.id}
                          destination={pin.destination}
                          cx={pin.dx}
                          cy={pin.dy}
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
                        <circle cx={cluster.anchorX} cy={cluster.anchorY} r={8.5} />
                        <text
                          x={cluster.anchorX}
                          y={cluster.anchorY}
                          dominantBaseline="central"
                          textAnchor="middle"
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

      <figcaption className="ddm__caption" aria-live="polite">
        {captionText}
      </figcaption>
      {selectedDistrictName && mappablePins.length > 0 ? (
        <p className="ddm__notice">
          {mappablePins.length}{' '}
          {mappablePins.length === 1 ? 'verified destination pin' : 'verified destination pins'} in{' '}
          {selectedDistrictName}
        </p>
      ) : null}
    </figure>
  );
}
