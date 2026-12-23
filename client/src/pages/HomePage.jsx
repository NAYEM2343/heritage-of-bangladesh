import { useCallback, useMemo, useState } from 'react';
import useHomeData from '../components/home/useHomeData.js';
import HeroSection from '../components/home/HeroSection.jsx';
import { HomeScrollProgress } from '../components/home/HomeScrollChoreography.jsx';
import HomeScrollRail from '../components/home/HomeScrollRail.jsx';
import HomeMarqueeSection from '../components/home/HomeMarqueeSection.jsx';
import RegionsSection from '../components/home/RegionsSection.jsx';
import HomeCategoriesSection from '../components/home/HomeCategoriesSection.jsx';
import HomeFeaturedSection, {
  buildDiverseShowcaseItems,
  selectFeaturedHeritage,
} from '../components/home/HomeFeaturedSection.jsx';
import HomeRecentlyAddedSection from '../components/home/HomeRecentlyAddedSection.jsx';
import HomeSearchSection from '../components/home/HomeSearchSection.jsx';
import HomeStatsSection from '../components/home/HomeStatsSection.jsx';
import HomeEditorialSection from '../components/home/HomeEditorialSection.jsx';
import { formatPlaceLabel } from '../components/home/homeFormatters.js';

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

  const showcaseItems = useMemo(() => {
    const heritageList = heritage.status === 'ready' ? heritage.records : [];
    const destinationList = destinationsState.status === 'ready' ? destinationsState.items : [];
    return buildDiverseShowcaseItems({
      heritageRecords: heritageList,
      destinations: destinationList,
      targetCount: 12,
    });
  }, [heritage.status, heritage.records, destinationsState.status, destinationsState.items]);

  const featuredRecords = useMemo(() => {
    if (heritage.status !== 'ready') return [];
    return selectFeaturedHeritage(heritage.records, 8);
  }, [heritage.status, heritage.records]);

  const slidesLoading =
    heritage.status === 'loading' && destinationsState.status === 'loading';

  const slides = useMemo(() => {
    if (slidesLoading) return [];
    const usable = (item) =>
      Boolean(item?.primaryImageUrl) && !failedHeroUrls.has(item.primaryImageUrl);
    const seenUrls = new Set();
    const collected = [];

    const addSlide = (slide) => {
      if (!slide.image || seenUrls.has(slide.image)) return;
      seenUrls.add(slide.image);
      collected.push(slide);
    };

    const records = heritage.status === 'ready'
      ? selectFeaturedHeritage(heritage.records.filter(usable), 6)
      : [];

    records.forEach((r) => {
      addSlide({
        key: `h-${r.id}`,
        title: r.title,
        category: r.categoryName || 'Heritage',
        to: `/heritage/${r.id}`,
        image: r.primaryImageUrl,
        place: formatPlaceLabel(r.districtName, r.divisionName),
      });
    });

    if (destinationsState.status === 'ready') {
      const destinations = destinationsState.items.filter((d) => usable(d) && d.slug);
      destinations.slice(0, 3).forEach((d) => {
        if (collected.length >= 8) return;
        addSlide({
          key: `d-${d.id}`,
          title: d.name,
          category: d.categoryName || 'Destination',
          to: `/destinations/${d.slug}`,
          image: d.primaryImageUrl,
          place: formatPlaceLabel(d.districtName, d.divisionName),
        });
      });
    }

    return collected;
  }, [
    slidesLoading,
    heritage.status,
    heritage.records,
    destinationsState.status,
    destinationsState.items,
    failedHeroUrls,
  ]);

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
      <HomeScrollProgress />
      <HomeScrollRail />

      <HeroSection
        slides={slides}
        slidesLoading={slidesLoading}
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
        records={showcaseItems}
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
