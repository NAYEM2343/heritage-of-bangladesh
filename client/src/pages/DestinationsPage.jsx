import { useCallback, useMemo, useState } from 'react';
import DestinationsHero from '../components/destinations/DestinationsHero';
import DestinationsDistrictMap from '../components/destinations/DestinationsDistrictMap';
import DestinationsWorkspace from '../components/destinations/DestinationsWorkspace';
import DistrictInfoPanel from '../components/destinations/DistrictInfoPanel';
import useDestinationsData from '../components/destinations/useDestinationsData';
import useDistrictDestinations from '../components/destinations/useDistrictDestinations';
import { filterHeritageByDistrict } from '../services/heritageService';
import '../components/destinations/DestinationsTheme.css';
import './DestinationsPage.css';

export default function DestinationsPage() {
  const { districts, heritage, reloadHeritage } = useDestinationsData();
  const [selectedId, setSelectedId] = useState(null);
  const [selectedMapRecord, setSelectedMapRecord] = useState(null);
  const [selectedDestinationId, setSelectedDestinationId] = useState(null);

  const {
    destinationsState,
    destinationDetailState,
    reloadDestinations,
    reloadDestinationDetail,
  } = useDistrictDestinations(selectedId, selectedDestinationId);

  const selectedDistrict = useMemo(() => {
    if (selectedId === null || selectedId === undefined) return null;
    const matched = districts.find((d) => d.id === selectedId);
    if (matched) return matched;
    if (selectedMapRecord?.id === selectedId) {
      return {
        id: selectedMapRecord.id,
        name: selectedMapRecord.name,
        divisionName: selectedMapRecord.GeoDivision ?? null,
        overview: null,
      };
    }
    return null;
  }, [districts, selectedId, selectedMapRecord]);

  const records = useMemo(
    () => filterHeritageByDistrict(heritage.records, selectedId),
    [heritage.records, selectedId]
  );

  const handleMapDistrictSelect = useCallback((record) => {
    setSelectedId(record?.id ?? null);
    setSelectedMapRecord(record ?? null);
    setSelectedDestinationId(null);
  }, []);

  const handleDestinationSelect = useCallback((destination) => {
    setSelectedDestinationId(destination?.id ?? null);
  }, []);

  const handleClearDestinationSelect = useCallback(() => {
    setSelectedDestinationId(null);
  }, []);

  return (
    <>
      <DestinationsHero />
      <DestinationsWorkspace>
        <section className="destinations-map-panel" aria-label="Bangladesh district map">
          <DestinationsDistrictMap
            selectedDistrictId={selectedId}
            onDistrictSelect={handleMapDistrictSelect}
            destinations={destinationsState.items}
            selectedDestinationId={selectedDestinationId}
            onDestinationSelect={handleDestinationSelect}
          />
        </section>
        <DistrictInfoPanel
          district={selectedDistrict}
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
    </>
  );
}
