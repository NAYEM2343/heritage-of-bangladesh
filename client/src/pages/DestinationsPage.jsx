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

  const divisionDistricts = useMemo(() => {
    if (!selectedDivision) return [];
    return districts
      .filter((d) => d.divisionId === selectedDivision.id)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [districts, selectedDivision]);

  const divisionDestinationsCount = useMemo(() => {
    if (!selectedDivision || destinations.status !== 'ready') return null;
    return destinations.items.filter(
      (item) => item.divisionId === selectedDivision.id
    ).length;
  }, [selectedDivision, destinations.status, destinations.items]);

  const divisionHeritageCount = useMemo(() => {
    if (!selectedDivision || heritage.status !== 'ready') return null;
    return heritage.records.filter(
      (record) => record.divisionId === selectedDivision.id
    ).length;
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
        destinationsStatus={destinations.status}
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
        />
      ) : (
        <DestinationsWorkspace>
          <section className="destinations-map-panel" aria-label="Bangladesh district map">
            <DestinationsDistrictMap
              selectedDistrictId={selectedId}
              zoomDistrictIds={divisionDistrictIds}
              onDistrictSelect={handleMapDistrictSelect}
              destinations={destinationsState.items}
              selectedDestinationId={selectedDestinationId}
              onDestinationSelect={handleDestinationSelect}
            />
          </section>
          <DistrictInfoPanel
            district={activeDistrict}
            divisions={divisions}
            selectedDivision={selectedDivision}
            divisionDistricts={divisionDistricts}
            divisionDestinationsCount={divisionDestinationsCount}
            divisionHeritageCount={divisionHeritageCount}
            onSelectDivision={handlePanelSelectDivision}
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
