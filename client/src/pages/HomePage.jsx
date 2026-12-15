import { useCallback, useMemo, useState } from 'react';
import useHomeData from '../components/home/useHomeData.js';
import HeroSection from '../components/home/HeroSection.jsx';
import HeritageArchiveSection from '../components/home/HeritageArchiveSection.jsx';
import FeaturedMapSection from '../components/home/FeaturedMapSection.jsx';
import RegionsSection from '../components/home/RegionsSection.jsx';
import DestinationsSection from '../components/home/DestinationsSection.jsx';
import CultureSection from '../components/home/CultureSection.jsx';
import ExploreMoreSection from '../components/home/ExploreMoreSection.jsx';

/**
 * Heritage of Bangladesh — The Living Monograph homepage.
 * Introduces the overall website across curated editorial sections backed by
 * live heritage, geography, category, and destination APIs.
 */
export default function HomePage() {
  const {
    heritage,
    heritageArchive,
    setHeritageOffset,
    divisionsState,
    districtsTotal,
    categoriesState,
    destinationsState,
    reloadHeritage,
    reloadDivisions,
    reloadCategories,
    reloadDestinations,
  } = useHomeData();

  const [failedHeroUrls, setFailedHeroUrls] = useState(() => new Set());

  const handleHeroImageError = useCallback((url) => {
    if (!url) return;
    setFailedHeroUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }, []);

  const heroDestination = useMemo(() => {
    if (destinationsState.status !== 'ready') return null;
    return (
      destinationsState.items.find(
        (item) =>
          item?.primaryImageUrl && !failedHeroUrls.has(item.primaryImageUrl)
      ) ?? null
    );
  }, [destinationsState.status, destinationsState.items, failedHeroUrls]);

  return (
    <>
      <HeroSection
        divisionsCount={
          divisionsState.status === 'ready' ? divisionsState.items.length : null
        }
        districtsTotal={districtsTotal}
        heritageTotal={
          heritage.status === 'ready' ? heritage.pagination?.total : null
        }
        categoriesTotal={
          categoriesState.status === 'ready' ? categoriesState.items.length : null
        }
        destinationsTotal={destinationsState.total}
        heroDestination={heroDestination}
        onHeroImageError={handleHeroImageError}
      />
      <HeritageArchiveSection
        heritage={heritageArchive}
        onRetry={reloadHeritage}
        onPageChange={setHeritageOffset}
      />
      <FeaturedMapSection
        districtsTotal={districtsTotal}
        destinationsTotal={destinationsState.total}
      />
      <RegionsSection
        divisionsState={divisionsState}
        heritage={heritage}
        onRetry={reloadDivisions}
      />
      <DestinationsSection
        destinationsState={destinationsState}
        excludedId={heroDestination?.id ?? null}
        onRetry={reloadDestinations}
      />
      <CultureSection
        categoriesState={categoriesState}
        heritage={heritage}
        onRetryCategories={reloadCategories}
        onRetryHeritage={reloadHeritage}
      />
      <ExploreMoreSection />
    </>
  );
}
