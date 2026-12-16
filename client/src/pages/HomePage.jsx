import { useCallback, useMemo, useState } from 'react';
import useHomeData from '../components/home/useHomeData.js';
import HeroSection from '../components/home/HeroSection.jsx';
import RegionsSection from '../components/home/RegionsSection.jsx';
import HomeCategoriesSection from '../components/home/HomeCategoriesSection.jsx';
import HomeFeaturedSection, {
  selectFeaturedHeritage,
} from '../components/home/HomeFeaturedSection.jsx';
import HomeRecentlyAddedSection from '../components/home/HomeRecentlyAddedSection.jsx';
import HomeSearchSection from '../components/home/HomeSearchSection.jsx';
import HomeStatsSection from '../components/home/HomeStatsSection.jsx';
import HeritageMarquee from '../components/home/HeritageMarquee.jsx';
import HomeStorySection from '../components/home/HomeStorySection.jsx';
import HomeEditorialSection from '../components/home/HomeEditorialSection.jsx';

/**
 * Heritage of Bangladesh — The Living Monograph homepage.
 * Presents the complete national heritage experience in sections A–H:
 * Hero, Divisions, Categories, Featured Heritage, Recently Added,
 * Heritage Search, National Heritage Statistics, and Editorial Introduction.
 */
export default function HomePage() {
  const {
    heritage,
    divisionsState,
    districtsTotal,
    categoriesState,
    destinationsState,
    reloadHeritage,
    reloadDivisions,
    reloadCategories,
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

  const featuredRecords = useMemo(() => {
    if (heritage.status !== 'ready') return [];
    return selectFeaturedHeritage(heritage.records, 6);
  }, [heritage.status, heritage.records]);

  const recentRecords = useMemo(() => {
    if (heritage.status !== 'ready' || !Array.isArray(heritage.records)) {
      return [];
    }
    const featuredIds = new Set(featuredRecords.map((r) => r.id));
    return [...heritage.records]
      .reverse()
      .filter((r) => !featuredIds.has(r.id))
      .slice(0, 6);
  }, [heritage.status, heritage.records, featuredRecords]);

  return (
    <>
      <HeroSection
        divisionsCount={
          divisionsState.status === 'ready' ? divisionsState.items.length : null
        }
        districtsTotal={districtsTotal}
        heritageTotal={
          heritage.status === 'ready' ? heritage.records.length : null
        }
        categoriesTotal={
          categoriesState.status === 'ready' ? categoriesState.items.length : null
        }
        destinationsTotal={destinationsState.total}
        heroDestination={heroDestination}
        onHeroImageError={handleHeroImageError}
      />

      <RegionsSection
        divisionsState={divisionsState}
        heritage={heritage}
        destinationsState={destinationsState}
        onRetry={reloadDivisions}
      />

      <HomeCategoriesSection
        categoriesState={categoriesState}
        onRetry={reloadCategories}
      />

      <HeritageMarquee />

      <HomeStorySection />

      <HomeFeaturedSection
        heritageStatus={heritage.status}
        heritageError={heritage.error}
        records={featuredRecords}
        onRetry={reloadHeritage}
      />

      <HomeRecentlyAddedSection
        heritageStatus={heritage.status}
        heritageError={heritage.error}
        records={recentRecords}
        onRetry={reloadHeritage}
      />

      <HomeSearchSection heritage={heritage} />

      <HomeStatsSection
        heritage={heritage}
        divisionsState={divisionsState}
        categoriesState={categoriesState}
      />

      <HomeEditorialSection />
    </>
  );
}
