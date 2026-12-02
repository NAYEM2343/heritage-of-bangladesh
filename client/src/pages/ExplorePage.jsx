import { useCallback, useEffect, useMemo, useState } from 'react';
import ExploreIntro from '../components/explore/ExploreIntro.jsx';
import ExploreSearchBar from '../components/explore/ExploreSearchBar.jsx';
import ExploreCategoryFilter from '../components/explore/ExploreCategoryFilter.jsx';
import ExploreDivisionFilter from '../components/explore/ExploreDivisionFilter.jsx';
import ExploreResultsState from '../components/explore/ExploreResultsState.jsx';
import ExploreHeritageCard from '../components/explore/ExploreHeritageCard.jsx';
import ExploreHeritageGrid from '../components/explore/ExploreHeritageGrid.jsx';
import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';
import {
  fetchDivisions,
  fetchHeritageCategories,
  fetchPublicHeritageRecords,
  parsePositiveHeritageId,
} from '../services/heritageService.js';
import './ExplorePage.css';

function formatRecordLocation(record) {
  const parts = [record.district_name, record.division_name].filter(Boolean);
  if (
    parts.length === 2 &&
    parts[0].trim().toLowerCase() === parts[1].trim().toLowerCase()
  ) {
    return parts[0];
  }
  return parts.join(', ') || undefined;
}

function mapFilterOptions(items) {
  return items
    .filter((item) => item && item.id != null && item.name)
    .map((item) => ({
      value: String(item.id),
      label: item.name,
    }));
}

export default function ExplorePage() {
  const [records, setRecords] = useState([]);
  const [categories, setCategories] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDivision, setSelectedDivision] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [status, setStatus] = useState('loading');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');

    fetchPublicHeritageRecords({ signal: controller.signal })
      .then(({ records: nextRecords }) => {
        setRecords(nextRecords);
        setStatus('ready');
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setRecords([]);
        setStatus('error');
      });

    fetchHeritageCategories({ signal: controller.signal })
      .then((nextCategories) => {
        setCategories(mapFilterOptions(nextCategories));
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setCategories([]);
      });

    fetchDivisions({ signal: controller.signal })
      .then((nextDivisions) => {
        setDivisions(mapFilterOptions(nextDivisions));
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setDivisions([]);
      });

    return () => {
      controller.abort();
    };
  }, [reloadCount]);

  const filteredRecords = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return records.filter((record) => {
      if (
        selectedCategory !== 'all' &&
        String(record.category_id) !== selectedCategory
      ) {
        return false;
      }
      if (
        selectedDivision !== 'all' &&
        String(record.division_id) !== selectedDivision
      ) {
        return false;
      }
      if (normalizedQuery) {
        const searchableText = [record.title, record.summary, record.details]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!searchableText.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });
  }, [records, selectedCategory, selectedDivision, searchQuery]);

  const handleRetry = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  return (
    <>
      <ExploreIntro />
      <section
        className="hb-explore-page__search"
        aria-label="Search and filter heritage records"
      >
        <div className="hb-explore-page__search-inner">
          <ExploreSearchBar onSearch={setSearchQuery} />
          <ExploreCategoryFilter
            categories={categories}
            value={selectedCategory}
            onChange={setSelectedCategory}
          />
          <ExploreDivisionFilter
            divisions={divisions}
            value={selectedDivision}
            onChange={setSelectedDivision}
          />
        </div>
      </section>
      <section
        className="hb-explore-page__results"
        aria-label="Heritage archive results"
      >
        <div className="hb-explore-page__results-inner">
          {status === 'ready' ? (
            filteredRecords.length > 0 ? (
              <ExploreHeritageGrid label="Heritage records">
                {filteredRecords.map((record) => {
                  const validId = parsePositiveHeritageId(record.id);
                  return (
                    <ExploreHeritageCard
                      key={record.id ?? record.title}
                      title={record.title}
                      description={record.summary || record.details || undefined}
                      image={record.primary_image_url || undefined}
                      category={record.category_name || undefined}
                      location={formatRecordLocation(record)}
                      href={validId ? `/heritage/${validId}` : undefined}
                      headingLevel={2}
                    />
                  );
                })}
              </ExploreHeritageGrid>
            ) : (
              <ExploreResultsState status="empty" />
            )
          ) : (
            <ExploreResultsState status={status} onRetry={handleRetry} />
          )}
        </div>
      </section>
      <RoutePlaceholder
        eyebrow="ARCHIVE ROUTE · EXPLORE"
        title="Explore Heritage"
        banglaTitle="ঐতিহ্য অন্বেষণ"
        routePath="/explore"
      />
    </>
  );
}
