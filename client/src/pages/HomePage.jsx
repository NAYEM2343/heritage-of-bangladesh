import useHomeData from '../components/home/useHomeData.js';
import HeroFrontispiece from '../components/home/HeroFrontispiece.jsx';
import Statement from '../components/home/Statement.jsx';
import ArchiveIndex from '../components/home/ArchiveIndex.jsx';
import PlateBand from '../components/home/PlateBand.jsx';
import RegionsIndex from '../components/home/RegionsIndex.jsx';
import BeginPaths from '../components/home/BeginPaths.jsx';

/**
 * Heritage of Bangladesh homepage framed as a printed atlas frontispiece
 * and table of contents.
 */
export default function HomePage() {
  const {
    heritage,
    setHeritageOffset,
    divisionsState,
    districtsTotal,
    categoriesTotal,
    destinationsPreview,
    reloadHeritage,
    reloadDivisions,
  } = useHomeData();

  return (
    <>
      <HeroFrontispiece />
      <Statement
        divisionsCount={
          divisionsState.status === 'ready' ? divisionsState.items.length : null
        }
        districtsTotal={districtsTotal}
        heritageTotal={
          heritage.status === 'ready' ? heritage.pagination?.total : null
        }
        categoriesTotal={categoriesTotal}
        destinationsTotal={destinationsPreview.total}
      />
      <ArchiveIndex
        heritage={heritage}
        onRetry={reloadHeritage}
        onPageChange={setHeritageOffset}
      />
      <PlateBand
        heritageRecords={heritage.records}
        destinationRecords={destinationsPreview.items}
      />
      <RegionsIndex
        divisionsState={divisionsState}
        heritage={heritage}
        onRetry={reloadDivisions}
      />
      <BeginPaths />
    </>
  );
}
