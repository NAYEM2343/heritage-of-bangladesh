import { useCallback, useMemo, useState } from 'react';
import useHomeData from '../components/home/useHomeData.js';
import HeroSection from '../components/home/HeroSection.jsx';
import HomeMarqueeSection from '../components/home/HomeMarqueeSection.jsx';
import RegionsSection from '../components/home/RegionsSection.jsx';
import HomeCategoriesSection from '../components/home/HomeCategoriesSection.jsx';
import HomeFeaturedSection, {
  selectFeaturedHeritage,
} from '../components/home/HomeFeaturedSection.jsx';
import HomeRecentlyAddedSection from '../components/home/HomeRecentlyAddedSection.jsx';
import HomeSearchSection from '../components/home/HomeSearchSection.jsx';
import HomeStatsSection from '../components/home/HomeStatsSection.jsx';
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

  const heroDestinations = useMemo(() => {
    if (destinationsState.status !== 'ready') return [];
    const picked = [];
    const seenIds = new Set();
    const seenDivisions = new Set();
    const skipNames = new Set(['al-aman bahela khatun mosque']);

    const preferWide = [...destinationsState.items].sort((a, b) => {
      const aPreferred =
        /201 dome|sixty dome|lalbagh|ahsan manzil|kantanagar|paharpur|somapura|sajek|ratargul|jaflong|adinath|cox/i.test(
          a?.name || ''
        )
          ? 0
          : 1;
      const bPreferred =
        /201 dome|sixty dome|lalbagh|ahsan manzil|kantanagar|paharpur|somapura|sajek|ratargul|jaflong|adinath|cox/i.test(
          b?.name || ''
        )
          ? 0
          : 1;
      if (aPreferred !== bPreferred) return aPreferred - bPreferred;
      const aScore = (a?.name?.length || 0) <= 28 ? 0 : 1;
      const bScore = (b?.name?.length || 0) <= 28 ? 0 : 1;
      return aScore - bScore;
    });

    for (const item of preferWide) {
      if (picked.length >= 4) break;
      const nameLower = String(item?.name || '').trim().toLowerCase();
      if (
        !item?.primaryImageUrl ||
        skipNames.has(nameLower) ||
        failedHeroUrls.has(item.primaryImageUrl) ||
        seenIds.has(item.id)
      ) {
        continue;
      }
      const divKey = item.divisionName || item.divisionId || item.id;
      if (seenDivisions.has(divKey)) continue;
      seenDivisions.add(divKey);
      seenIds.add(item.id);
      picked.push(item);
    }

    if (picked.length < 4) {
      for (const item of preferWide) {
        if (picked.length >= 4) break;
        const nameLower = String(item?.name || '').trim().toLowerCase();
        if (
          !item?.primaryImageUrl ||
          skipNames.has(nameLower) ||
          failedHeroUrls.has(item.primaryImageUrl) ||
          seenIds.has(item.id)
        ) {
          continue;
        }
        seenIds.add(item.id);
        picked.push(item);
      }
    }

    return picked;
  }, [destinationsState.status, destinationsState.items, failedHeroUrls]);

  const featuredRecords = useMemo(() => {
    if (heritage.status !== 'ready') return [];
    return selectFeaturedHeritage(heritage.records, 8);
  }, [heritage.status, heritage.records]);

  const recentRecords = useMemo(() => {
    if (heritage.status !== 'ready' || !Array.isArray(heritage.records)) {
      return [];
    }
    const featuredIds = new Set(featuredRecords.map((r) => r.id));
    return [...heritage.records]
      .reverse()
      .filter((r) => !featuredIds.has(r.id))
      .slice(0, 8);
  }, [heritage.status, heritage.records, featuredRecords]);

  return (
    <>
      <HeroSection
        heroDestinations={heroDestinations}
        onHeroImageError={handleHeroImageError}
      />

      <HomeMarqueeSection
        heritage={heritage}
        divisionsState={divisionsState}
        categoriesState={categoriesState}
      />

      <HomeEditorialSection />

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

      <HomeFeaturedSection
        heritageStatus={heritage.status}
        heritageError={heritage.error}
        records={featuredRecords}
        onRetry={reloadHeritage}
      />

      <HomeSearchSection heritage={heritage} />

      <HomeRecentlyAddedSection
        heritageStatus={heritage.status}
        heritageError={heritage.error}
        records={recentRecords}
        onRetry={reloadHeritage}
      />

      <HomeStatsSection
        heritage={heritage}
        divisionsState={divisionsState}
        districtsTotal={districtsTotal}
        categoriesState={categoriesState}
        destinationsTotal={destinationsState.total}
      />
    </>
  );
}
