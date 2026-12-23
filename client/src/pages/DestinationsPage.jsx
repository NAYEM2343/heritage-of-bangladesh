import { useCallback, useMemo, useState } from 'react';
import DestinationsHero from '../components/destinations/DestinationsHero';
import DestinationsViewBar from '../components/destinations/DestinationsViewBar';
import DestinationsDistrictMap from '../components/destinations/DestinationsDistrictMap';
import DestinationsWorkspace from '../components/destinations/DestinationsWorkspace';
import DistrictInfoPanel from '../components/destinations/DistrictInfoPanel';
import DestinationsIndexView from '../components/destinations/DestinationsIndexView';
import useDestinationsData from '../components/destinations/useDestinationsData';
import useDestinationsUrlState from '../components/destinations/useDestinationsUrlState';
import useDistrictDestinations from '../components/destinations/useDistrictDestinations';
import { filterHeritageByDistrict } from '../services/heritageService';
import '../components/destinations/DestinationsTheme.css';
import './DestinationsPage.css';

export default function DestinationsPage() {
  const {
    status: coreStatus,
    error: coreError,
    districts,
    divisions,
    heritage,
    destinations,
    reloadCore,
    reloadHeritage,
    reloadDestinations,
  } = useDestinationsData();

  const {
    view,
    selectedDivision,
    selectedDistrict,
    selectDivision,
    selectDistrict,
    clearGeoSelection,
    setViewMode,
    openMapAtDistrict,
  } = useDestinationsUrlState({ divisions, districts, coreStatus });

  const [pendingMapRecord, setPendingMapRecord] = useState(null);
  const [selectedDestinationId, setSelectedDestinationId] = useState(null);
  const [hoveredDivisionId, setHoveredDivisionId] = useState(null);
  const [atlasQuery, setAtlasQuery] = useState('');

  const selectedId =
    selectedDistrict?.id ??
    (coreStatus !== 'ready' ? pendingMapRecord?.id ?? null : null);

  const activeDistrict = useMemo(() => {
    if (selectedDistrict) return selectedDistrict;
    if (coreStatus !== 'ready' && pendingMapRecord?.id === selectedId) {
      return {
        id: pendingMapRecord.id,
        name: pendingMapRecord.name,
        divisionName: pendingMapRecord.GeoDivision ?? null,
        overview: null,
      };
    }
    return null;
  }, [selectedDistrict, coreStatus, pendingMapRecord, selectedId]);

  const districtStats = useMemo(() => {
    const map = new Map();
    for (const d of districts) {
      map.set(d.id, {
        destinations: 0,
        heritage: 0,
        featuredImage: null,
        divisionName: d.divisionName || null,
      });
    }
    if (destinations.status === 'ready') {
      for (const item of destinations.items) {
        if (!item?.districtId) continue;
        const entry = map.get(item.districtId) ?? {
          destinations: 0,
          heritage: 0,
          featuredImage: null,
          divisionName: item.divisionName || null,
        };
        entry.destinations += 1;
        if (!entry.featuredImage && item.primaryImageUrl) {
          entry.featuredImage = item.primaryImageUrl;
        }
        map.set(item.districtId, entry);
      }
    }
    if (heritage.status === 'ready') {
      for (const rec of heritage.records) {
        if (!rec?.districtId) continue;
        const entry = map.get(rec.districtId) ?? {
          destinations: 0,
          heritage: 0,
          featuredImage: null,
          divisionName: rec.divisionName || null,
        };
        entry.heritage += 1;
        map.set(rec.districtId, entry);
      }
    }
    return map;
  }, [districts, destinations.status, destinations.items, heritage.status, heritage.records]);

  const divisionCounts = useMemo(() => {
    const counts = new Map();
    if (destinations.status !== 'ready') return counts;
    for (const item of destinations.items) {
      if (!item?.divisionId) continue;
      counts.set(item.divisionId, (counts.get(item.divisionId) ?? 0) + 1);
    }
    return counts;
  }, [destinations.status, destinations.items]);

  const activeDistrictsCount = useMemo(() => {
    let count = 0;
    for (const stats of districtStats.values()) {
      if (stats.destinations > 0) count += 1;
    }
    return count;
  }, [districtStats]);

  const featuredDestinations = useMemo(() => {
    if (destinations.status !== 'ready') return [];
    const seenDivs = new Set();
    const picked = [];
    for (const item of destinations.items) {
      if (picked.length >= 4) break;
      if (!item?.primaryImageUrl || !item?.slug) continue;
      const divKey = item.divisionId ?? item.id;
      if (seenDivs.has(divKey)) continue;
      seenDivs.add(divKey);
      picked.push(item);
    }
    if (picked.length < 4) {
      for (const item of destinations.items) {
        if (picked.length >= 4) break;
        if (!item?.primaryImageUrl || !item?.slug) continue;
        if (picked.some((p) => p.id === item.id)) continue;
        picked.push(item);
      }
    }
    return picked;
  }, [destinations.status, destinations.items]);

  const hoveredDivisionDistrictIds = useMemo(() => {
    if (!hoveredDivisionId) return null;
    const set = new Set();
    for (const d of districts) {
      if (d.divisionId === hoveredDivisionId) set.add(d.id);
    }
    return set.size > 0 ? set : null;
  }, [hoveredDivisionId, districts]);

  const searchMatchedDistrictIds = useMemo(() => {
    const q = atlasQuery.trim().toLowerCase();
    if (!q) return null;
    const set = new Set();
    for (const d of districts) {
      if (
        d.name?.toLowerCase().includes(q) ||
        d.divisionName?.toLowerCase().includes(q)
      ) {
        set.add(d.id);
      }
    }
    if (destinations.status === 'ready') {
      for (const item of destinations.items) {
        if (
          item.districtId &&
          (item.name?.toLowerCase().includes(q) ||
            item.categoryName?.toLowerCase().includes(q))
        ) {
          set.add(item.districtId);
        }
      }
    }
    return set.size > 0 ? set : new Set();
  }, [atlasQuery, districts, destinations.status, destinations.items]);

  const divisionDistricts = useMemo(() => {
    if (!selectedDivision) return [];
    return districts
      .filter((d) => d.divisionId === selectedDivision.id)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [districts, selectedDivision]);

  const divisionDestinationsCount = useMemo(() => {
    if (!selectedDivision || destinations.status !== 'ready') return null;
    return destinations.items.filter((item) => item.divisionId === selectedDivision.id).length;
  }, [selectedDivision, destinations.status, destinations.items]);

  const divisionHeritageCount = useMemo(() => {
    if (!selectedDivision || heritage.status !== 'ready') return null;
    return heritage.records.filter((record) => record.divisionId === selectedDivision.id).length;
  }, [selectedDivision, heritage.status, heritage.records]);

  const {
    destinationsState,
    destinationDetailState,
    reloadDestinationDetail,
  } = useDistrictDestinations(selectedId, selectedDestinationId, destinations);

  const records = useMemo(
    () => filterHeritageByDistrict(heritage.records, selectedId),
    [heritage.records, selectedId]
  );

  const handleMapDistrictSelect = useCallback(
    (record) => {
      setSelectedDestinationId(null);
      if (!record) {
        setPendingMapRecord(null);
        clearGeoSelection();
        return;
      }
      if (coreStatus !== 'ready') {
        setPendingMapRecord(record);
        return;
      }
      setPendingMapRecord(null);
      selectDistrict(record);
    },
    [coreStatus, selectDistrict, clearGeoSelection]
  );

  const handlePanelSelectDivision = useCallback(
    (division) => {
      setSelectedDestinationId(null);
      setPendingMapRecord(null);
      selectDivision(division);
    },
    [selectDivision]
  );

  const handlePanelSelectDistrict = useCallback(
    (district) => {
      setSelectedDestinationId(null);
      setPendingMapRecord(null);
      selectDistrict(district);
    },
    [selectDistrict]
  );

  const handleClearSelection = useCallback(() => {
    setSelectedDestinationId(null);
    setPendingMapRecord(null);
    clearGeoSelection();
  }, [clearGeoSelection]);

  const handleOpenOnMap = useCallback(
    (districtInput) => {
      setSelectedDestinationId(null);
      setPendingMapRecord(null);
      openMapAtDistrict(districtInput);
    },
    [openMapAtDistrict]
  );

  const handleDestinationSelect = useCallback((destination) => {
    setSelectedDestinationId(destination?.id ?? null);
  }, []);

  const handleClearDestinationSelect = useCallback(() => {
    setSelectedDestinationId(null);
  }, []);

  const divisionDistrictIds = useMemo(
    () =>
      selectedDivision && !selectedDistrict
        ? divisionDistricts.map((d) => d.id)
        : null,
    [selectedDivision, selectedDistrict, divisionDistricts]
  );

  const totalCount =
    destinations.status === 'ready'
      ? destinations.total ?? destinations.items.length
      : null;

  return (
    <>
      <DestinationsHero />

      <DestinationsViewBar
        view={view}
        onChangeView={setViewMode}
        selectedDivision={selectedDivision}
        selectedDistrict={selectedDistrict}
        onClearGeo={handleClearSelection}
        totalDestinations={totalCount}
        activeDistrictsCount={activeDistrictsCount}
        totalDistrictsCount={districts.length || 64}
        destinationsStatus={destinations.status}
        searchQuery={atlasQuery}
        onSearchChange={setAtlasQuery}
      />

      {view === 'index' ? (
        <DestinationsIndexView
          destinations={destinations}
          divisions={divisions}
          districts={districts}
          coreStatus={coreStatus}
          coreError={coreError}
          selectedDivision={selectedDivision}
          selectedDistrict={selectedDistrict}
          onSelectDivision={handlePanelSelectDivision}
          onSelectDistrict={handlePanelSelectDistrict}
          onClearGeo={handleClearSelection}
          onOpenOnMap={handleOpenOnMap}
          onRetryCore={reloadCore}
          onRetryDestinations={reloadDestinations}
          externalSearchQuery={atlasQuery}
          onExternalSearchChange={setAtlasQuery}
        />
      ) : (
        <DestinationsWorkspace>
          <section className="destinations-map-panel" aria-label="Bangladesh district map">
            <DestinationsDistrictMap
              selectedDistrictId={selectedId}
              zoomDistrictIds={divisionDistrictIds}
              hoveredDivisionDistrictIds={hoveredDivisionDistrictIds}
              searchMatchedDistrictIds={searchMatchedDistrictIds}
              districtStats={districtStats}
              onDistrictSelect={handleMapDistrictSelect}
              destinations={destinationsState.items}
              selectedDestinationId={selectedDestinationId}
              onDestinationSelect={handleDestinationSelect}
            />
          </section>
          <DistrictInfoPanel
            district={activeDistrict}
            divisions={divisions}
            allDistricts={districts}
            divisionCounts={divisionCounts}
            featuredDestinations={featuredDestinations}
            totalDestinationsCount={totalCount ?? 0}
            activeDistrictsCount={activeDistrictsCount}
            selectedDivision={selectedDivision}
            divisionDistricts={divisionDistricts}
            divisionDestinationsCount={divisionDestinationsCount}
            divisionHeritageCount={divisionHeritageCount}
            onSelectDivision={handlePanelSelectDivision}
            onHoverDivision={setHoveredDivisionId}
            onSelectDistrict={handlePanelSelectDistrict}
            onClearSelection={handleClearSelection}
            records={records}
            heritageStatus={heritage.status}
            heritageError={heritage.error}
            onRetryHeritage={reloadHeritage}
            destinationsState={destinationsState}
            destinationDetailState={destinationDetailState}
            selectedDestinationId={selectedDestinationId}
            onSelectDestination={handleDestinationSelect}
            onClearDestinationSelect={handleClearDestinationSelect}
            onRetryDestinations={reloadDestinations}
            onRetryDestinationDetail={reloadDestinationDetail}
          />
        </DestinationsWorkspace>
      )}
    </>
  );
}
