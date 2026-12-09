import { useMemo } from 'react';
import DiscoverIntro from '../components/discover/DiscoverIntro.jsx';
import DiscoverPathways from '../components/discover/DiscoverPathways.jsx';
import DiscoverFeaturedStories from '../components/discover/DiscoverFeaturedStories.jsx';
import DiscoverHeritageCategories from '../components/discover/DiscoverHeritageCategories.jsx';
import DiscoverRegionalHighlights from '../components/discover/DiscoverRegionalHighlights.jsx';
import DiscoverHeritageTimeline from '../components/discover/DiscoverHeritageTimeline.jsx';
import DiscoverCulturalNote from '../components/discover/DiscoverCulturalNote.jsx';
import useDiscoverData from '../components/discover/useDiscoverData.js';

export default function DiscoverPage() {
  const {
    heritage,
    categoriesState,
    divisionsState,
    reloadHeritage,
    reloadCategories,
    reloadDivisions,
  } = useDiscoverData();

  const featuredStories = useMemo(() => {
    if (heritage.status !== 'ready') return [];
    return heritage.records.slice(0, 3).map((record) => ({
      id: record.id,
      title: record.title,
      category:
        [record.categoryName, record.districtName].filter(Boolean).join(' · ') ||
        undefined,
      description: record.summary || undefined,
      image: record.primaryImageUrl || undefined,
      href: `/heritage/${record.id}`,
    }));
  }, [heritage.status, heritage.records]);

  const categories = useMemo(() => {
    if (categoriesState.status !== 'ready') return [];
    return categoriesState.items.map((cat) => ({
      id: cat.id,
      title: cat.name,
      meta:
        typeof cat.publishedCount === 'number'
          ? `${cat.publishedCount} ${
              cat.publishedCount === 1 ? 'record' : 'records'
            }`
          : undefined,
      description: cat.description || undefined,
      href: `/explore?category=${encodeURIComponent(cat.slug || String(cat.id))}`,
    }));
  }, [categoriesState.status, categoriesState.items]);

  const divisions = useMemo(() => {
    if (divisionsState.status !== 'ready') return [];

    const heritageCountsByDivision = heritage.isComplete
      ? heritage.records.reduce((acc, record) => {
          if (record?.divisionId != null) {
            acc.set(record.divisionId, (acc.get(record.divisionId) || 0) + 1);
          }
          return acc;
        }, new Map())
      : null;

    return divisionsState.items.map((division) => {
      const parts = [];
      if (typeof division.districtCount === 'number') {
        parts.push(
          `${division.districtCount} ${
            division.districtCount === 1 ? 'district' : 'districts'
          }`
        );
      }
      if (heritageCountsByDivision) {
        const count = heritageCountsByDivision.get(division.id) ?? 0;
        parts.push(`${count} ${count === 1 ? 'heritage record' : 'heritage records'}`);
      }

      return {
        id: division.id,
        name: division.name,
        meta: parts.join(' · ') || undefined,
        description: division.description || undefined,
        href: `/discover/${division.slug}`,
      };
    });
  }, [divisionsState.status, divisionsState.items, heritage.isComplete, heritage.records]);

  return (
    <>
      <DiscoverIntro />
      <DiscoverPathways />
      <DiscoverFeaturedStories
        stories={featuredStories}
        status={heritage.status}
        error={heritage.error}
        onRetry={reloadHeritage}
      />
      <DiscoverHeritageCategories
        categories={categories}
        status={categoriesState.status}
        error={categoriesState.error}
        onRetry={reloadCategories}
      />
      <DiscoverRegionalHighlights
        divisions={divisions}
        status={divisionsState.status}
        error={divisionsState.error}
        onRetry={reloadDivisions}
      />
      <DiscoverHeritageTimeline />
      <DiscoverCulturalNote />
    </>
  );
}
