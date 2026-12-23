import { useEffect, useRef, useState } from 'react';
import './GoogleMapsOverlayLayer.css';

const BANGLADESH_CENTER = { lat: 23.685, lng: 90.3563 };
const GOOGLE_SCRIPT_ID = 'hb-google-maps-sdk';

const LIGHT_MAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#f3efe6' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#4c5049' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f8f6f0' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#dce6ec' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#5b7080' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#ece6da' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#e4e7dc' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#e2ddd2' }] },
  { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: '#686b63' }] },
];

const DARK_MAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#0d1f19' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#c9c3b4' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#071410' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#09202a' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#142c24' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1c3a30' }] },
  { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: '#c9a252' }] },
];

let googleMapsLoaderPromise = null;

function loadGoogleMapsSdk(apiKey) {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps requires a browser environment.'));
  }
  if (window.google?.maps?.Map) {
    return Promise.resolve(window.google.maps);
  }
  if (googleMapsLoaderPromise) {
    return googleMapsLoaderPromise;
  }

  googleMapsLoaderPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.google?.maps?.Map) resolve(window.google.maps);
        else reject(new Error('Google Maps SDK loaded without Map constructor.'));
      });
      existing.addEventListener('error', () => {
        googleMapsLoaderPromise = null;
        reject(new Error('Failed to load Google Maps SDK.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.id = GOOGLE_SCRIPT_ID;
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
    script.onload = () => {
      if (window.google?.maps?.Map) {
        resolve(window.google.maps);
      } else {
        googleMapsLoaderPromise = null;
        reject(new Error('Google Maps failed to initialize.'));
      }
    };
    script.onerror = () => {
      googleMapsLoaderPromise = null;
      reject(new Error('Unable to load Google Maps. Check network and API key.'));
    };
    document.head.appendChild(script);
  });

  return googleMapsLoaderPromise;
}

function getIsDarkMode() {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

export default function GoogleMapsOverlayLayer({
  apiKey,
  geojsonUrl,
  mappingUrl,
  selectedDistrictId = null,
  visitedIds = null,
  onDistrictSelect,
  onError,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const mappingByCodeRef = useRef(new Map());
  const onSelectRef = useRef(onDistrictSelect);
  const onErrorRef = useRef(onError);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    onSelectRef.current = onDistrictSelect;
  }, [onDistrictSelect]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    let cancelled = false;
    const prevAuthFailure = window.gm_authFailure;

    window.gm_authFailure = () => {
      if (!cancelled) {
        setStatus('error');
        onErrorRef.current?.('Google Maps rejected the configured API key.');
      }
      if (typeof prevAuthFailure === 'function') prevAuthFailure();
    };

    async function init() {
      try {
        const [maps, geoRes, mapRes] = await Promise.all([
          loadGoogleMapsSdk(apiKey),
          fetch(geojsonUrl),
          fetch(mappingUrl),
        ]);
        if (cancelled || !containerRef.current) return;
        if (!geoRes.ok || !mapRes.ok) {
          throw new Error('Failed to load district boundary data.');
        }

        const geojson = await geoRes.json();
        const rawMapping = await mapRes.json();
        const entries = Array.isArray(rawMapping) ? rawMapping : rawMapping?.mapping || [];
        const byCode = new Map();
        for (const entry of entries) {
          if (entry?.GeoJSONCode && entry?.DatabaseID) {
            byCode.set(entry.GeoJSONCode, {
              id: entry.DatabaseID,
              name: entry.DatabaseName || entry.GeoJSONName,
              geojsonCode: entry.GeoJSONCode,
            });
          }
        }
        mappingByCodeRef.current = byCode;

        const map = new maps.Map(containerRef.current, {
          center: BANGLADESH_CENTER,
          zoom: 7,
          minZoom: 6,
          maxZoom: 15,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          styles: getIsDarkMode() ? DARK_MAP_STYLES : LIGHT_MAP_STYLES,
        });
        mapRef.current = map;

        map.data.addGeoJson(geojson);
        map.data.addListener('click', (event) => {
          const code = event.feature.getProperty('adm2_pcode');
          const record = mappingByCodeRef.current.get(code);
          if (record) {
            onSelectRef.current?.(record);
          }
        });

        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        onErrorRef.current?.(err?.message || 'Unable to load Google Maps layer.');
      }
    }

    init();

    const observer = new MutationObserver(() => {
      if (mapRef.current) {
        mapRef.current.setOptions({
          styles: getIsDarkMode() ? DARK_MAP_STYLES : LIGHT_MAP_STYLES,
        });
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      window.gm_authFailure = prevAuthFailure;
      mapRef.current = null;
    };
  }, [apiKey, geojsonUrl, mappingUrl]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== 'ready') return;

    const isDark = getIsDarkMode();
    map.data.setStyle((feature) => {
      const code = feature.getProperty('adm2_pcode');
      const record = mappingByCodeRef.current.get(code);
      const isSelected = record && Number(record.id) === Number(selectedDistrictId);
      const isVisited = record && visitedIds instanceof Set && visitedIds.has(record.id);

      let fillColor = isDark ? '#142c24' : '#f3efe6';
      let fillOpacity = 0.28;
      let strokeColor = isDark ? '#c9a252' : '#8c7655';
      let strokeWeight = 1;

      if (isVisited) {
        fillColor = isDark ? '#74c99e' : '#98a090';
        fillOpacity = 0.52;
      }
      if (isSelected) {
        fillColor = isDark ? '#4a6b5e' : '#cdb797';
        fillOpacity = 0.62;
        strokeColor = isDark ? '#ead8b4' : '#9c5238';
        strokeWeight = 2.2;
      }

      return { fillColor, fillOpacity, strokeColor, strokeWeight };
    });
  }, [status, selectedDistrictId, visitedIds]);

  return (
    <div className="hb-gmap-layer" aria-label="Google Maps district overlay">
      <div ref={containerRef} className="hb-gmap-layer__canvas" />
      {status === 'loading' ? (
        <div className="hb-gmap-layer__status" role="status">
          Loading Google Maps layer…
        </div>
      ) : null}
    </div>
  );
}
