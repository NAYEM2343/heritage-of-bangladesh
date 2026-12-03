import { useCallback, useMemo, useState } from 'react';
import DestinationsHero from '../components/destinations/DestinationsHero';
import DestinationsMapStage from '../components/destinations/DestinationsMapStage';
import DestinationsWorkspace from '../components/destinations/DestinationsWorkspace';
import DistrictSelector from '../components/destinations/DistrictSelector';
import DistrictInfoPanel from '../components/destinations/DistrictInfoPanel';
import useDestinationsData from '../components/destinations/useDestinationsData';
import { filterHeritageByDistrict } from '../services/heritageService';
import '../components/destinations/DestinationsTheme.css';

export default function DestinationsPage() {
  const {
    districts,
    divisions,
    status,
    error,
    heritage,
    reloadCore,
    reloadHeritage,
  } = useDestinationsData();
  const [selectedId, setSelectedId] = useState(null);

  const selectedDistrict = useMemo(
    () => districts.find((d) => d.id === selectedId) ?? null,
    [districts, selectedId]
  );

  const records = useMemo(
    () => filterHeritageByDistrict(heritage.records, selectedId),
    [heritage.records, selectedId]
  );

  const handleSelect = useCallback((id) => {
    setSelectedId(id);
    // On narrow screens the panel sits below the list; bring it into view.
    if (window.matchMedia('(max-width: 63.99rem)').matches) {
      requestAnimationFrame(() => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document
          .getElementById('destination-district-panel')
          ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
    }
  }, []);

  return (
    <>
      <DestinationsHero />
      <DestinationsMapStage selectedDistrictName={selectedDistrict?.name ?? null} />
      <DestinationsWorkspace>
        <DistrictSelector
          districts={districts}
          divisions={divisions}
          status={status}
          error={error}
          onRetry={reloadCore}
          selectedId={selectedId}
          onSelect={handleSelect}
        />
        <DistrictInfoPanel
          district={selectedDistrict}
          records={records}
          heritageStatus={heritage.status}
          heritageError={heritage.error}
          onRetryHeritage={reloadHeritage}
        />
      </DestinationsWorkspace>
    </>
  );
}
