import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import ExploreIntro from '../components/explore/ExploreIntro.jsx';
import ExploreSearchBar from '../components/explore/ExploreSearchBar.jsx';
import ExploreCategoryFilter from '../components/explore/ExploreCategoryFilter.jsx';
import ExploreDivisionFilter from '../components/explore/ExploreDivisionFilter.jsx';
import ExploreResultsState from '../components/explore/ExploreResultsState.jsx';
import ExploreHeritageCard from '../components/explore/ExploreHeritageCard.jsx';
import ExploreHeritageGrid from '../components/explore/ExploreHeritageGrid.jsx';
import {
  fetchAllHeritageRecords,
  fetchDivisions,
  fetchHeritageCategories,
  parsePositiveHeritageId,
} from '../services/heritageService.js';
import './ExplorePage.css';

function formatRecordLocation(record) {
  const parts = [record.districtName, record.divisionName].filter(Boolean);
  if (
    parts.length === 2 &&
    parts[0].trim().toLowerCase() === parts[1].trim().toLowerCase()
  ) {
    return parts[0];
  }
  return parts.join(', ') || undefined;
}

function mapCategoryItems(items) {
  return items
    .filter((item) => item && item.id != null && item.name)
    .map((item) => ({
      value: String(item.id),
      label: item.name,
      slug: typeof item.slug === 'string' && item.slug.trim() ? item.slug.trim().toLowerCase() : null,
    }));
}

function mapDivisionOptions(items) {
  return items
    .filter((item) => item && item.id != null && item.name)
    .map((item) => ({
      value: String(item.id),
      label: item.name,
    }));
}

function resolveCategoryParam(rawParam, categories) {
  if (typeof rawParam !== 'string') return null;
  const normalized = rawParam.trim().toLowerCase();
  if (!normalized || normalized === 'all') return null;
  return (
    categories.find(
      (cat) => (cat.slug && cat.slug === normalized) || cat.value === normalized
    ) ?? null
  );
}

const VALID_SORTS = new Set(['newest', 'oldest', 'title_asc', 'title_desc']);

const SORT_OPTIONS = [
  { value: 'oldest', label: 'Oldest' },
  { value: 'title_asc', label: 'Title (A–Z)' },
  { value: 'title_desc', label: 'Title (Z–A)' },
];

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [records, setRecords] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [divisions, setDivisions] = useState([]);
  const [status, setStatus] = useState('loading');
  const [reloadCount, setReloadCount] = useState(0);

  const rawCategoryParam = searchParams.get('category');
  const rawDivisionParam = searchParams.get('division');
  const selectedDivision = rawDivisionParam || 'all';
  const rawQueryParam = searchParams.get('q') ?? '';
  const searchQuery = rawQueryParam.trim();
  const rawSortParam = (searchParams.get('sort') || '').trim().toLowerCase();
  const selectedSort = VALID_SORTS.has(rawSortParam) ? rawSortParam : 'newest';

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');

    fetchAllHeritageRecords({ sort: selectedSort, signal: controller.signal })
      .then((nextRecords) => {
        if (controller.signal.aborted) return;
        setRecords(nextRecords);
        setStatus('ready');
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setRecords([]);
        setStatus('error');
      });

    return () => {
      controller.abort();
    };
  }, [selectedSort, reloadCount]);

  useEffect(() => {
    const controller = new AbortController();

    fetchHeritageCategories({ signal: controller.signal })
      .then((nextCategories) => {
        if (controller.signal.aborted) return;
        setCategories(mapCategoryItems(nextCategories));
        setCategoriesLoaded(true);
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setCategories([]);
        setCategoriesLoaded(false);
      });

    fetchDivisions({ signal: controller.signal })
      .then((nextDivisions) => {
        if (controller.signal.aborted) return;
        setDivisions(mapDivisionOptions(nextDivisions));
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setDivisions([]);
      });

    return () => {
      controller.abort();
    };
  }, [reloadCount]);

  const matchedCategory = useMemo(
    () => resolveCategoryParam(rawCategoryParam, categories),
    [rawCategoryParam, categories]
  );

  // Sync canonical category slug in URL when categories are loaded and ?category= is invalid or numeric.
  useEffect(() => {
    if (!categoriesLoaded || rawCategoryParam === null) return;
    const next = new URLSearchParams(searchParams);
    if (matchedCategory) {
      const canonical = matchedCategory.slug || matchedCategory.value;
      if (rawCategoryParam !== canonical) {
        next.set('category', canonical);
        setSearchParams(next, { replace: true, preventScrollReset: true });
      }
    } else if (categories.length > 0) {
      next.delete('category');
      setSearchParams(next, { replace: true, preventScrollReset: true });
    }
  }, [categoriesLoaded, rawCategoryParam, matchedCategory, categories.length, searchParams, setSearchParams]);

  const selectedCategory = matchedCategory ? matchedCategory.value : 'all';

  const handleSearchChange = useCallback(
    (nextQuery) => {
      const trimmed = typeof nextQuery === 'string' ? nextQuery.trim() : '';
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set('q', trimmed);
      } else {
        next.delete('q');
      }
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: false, preventScrollReset: true });
      }
    },
    [searchParams, setSearchParams]
  );

  const handleSortChange = useCallback(
    (nextSort) => {
      const next = new URLSearchParams(searchParams);
      if (!nextSort || nextSort === 'newest') {
        next.delete('sort');
      } else if (VALID_SORTS.has(nextSort)) {
        next.set('sort', nextSort);
      }
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: false, preventScrollReset: true });
      }
    },
    [searchParams, setSearchParams]
  );

  const handleCategoryChange = useCallback(
    (nextValue) => {
      const next = new URLSearchParams(searchParams);
      if (!nextValue || nextValue === 'all') {
        next.delete('category');
      } else {
        const match = categories.find((cat) => cat.value === nextValue);
        next.set('category', match?.slug || nextValue);
      }
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: false, preventScrollReset: true });
      }
    },
    [categories, searchParams, setSearchParams]
  );

  const handleDivisionChange = useCallback(
    (nextDivision) => {
      const next = new URLSearchParams(searchParams);
      if (!nextDivision || nextDivision === 'all') {
        next.delete('division');
      } else {
        next.set('division', nextDivision);
      }
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: false, preventScrollReset: true });
      }
    },
    [searchParams, setSearchParams]
  );

  const filteredRecords = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const pendingCategorySlug =
      !categoriesLoaded && rawCategoryParam
        ? rawCategoryParam.trim().toLowerCase()
        : null;

    const matched = records.filter((record) => {
      if (selectedCategory !== 'all') {
        if (String(record.categoryId) !== selectedCategory) {
          return false;
        }
      } else if (pendingCategorySlug && pendingCategorySlug !== 'all') {
        const matchesPending =
          record.categorySlug?.toLowerCase() === pendingCategorySlug ||
          String(record.categoryId) === pendingCategorySlug;
        if (!matchesPending) {
          return false;
        }
      }

      if (
        selectedDivision !== 'all' &&
        String(record.divisionId) !== selectedDivision
      ) {
        return false;
      }
      if (normalizedQuery) {
        const searchableText = [
          record.title,
          record.summary,
          record.details,
          record.specialtyTag,
          record.districtName,
          record.divisionName,
          record.categoryName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!searchableText.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });

    if (rawSortParam === 'newest') {
      return [...matched].reverse();
    }
    return matched;
  }, [
    records,
    selectedCategory,
    categoriesLoaded,
    rawCategoryParam,
    selectedDivision,
    searchQuery,
    rawSortParam,
  ]);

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
          <ExploreSearchBar value={rawQueryParam} onSearch={handleSearchChange} />
          <ExploreCategoryFilter
            categories={categories}
            value={selectedCategory}
            onChange={handleCategoryChange}
          />
          <ExploreDivisionFilter
            divisions={divisions}
            value={selectedDivision}
            onChange={handleDivisionChange}
          />
          <ExploreDivisionFilter
            id="hb-explore-sort-filter"
            label="Sort"
            allValue="newest"
            allLabel="Newest"
            divisions={SORT_OPTIONS}
            value={selectedSort}
            onChange={handleSortChange}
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
                {filteredRecords.map((record, index) => {
                  const validId = parsePositiveHeritageId(record.id);
                  return (
                    <ExploreHeritageCard
                      key={record.id ?? record.title}
                      index={index}
                      title={record.title}
                      description={record.summary || record.details || undefined}
                      image={record.primaryImageUrl || undefined}
                      category={record.categoryName || undefined}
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
    </>
  );
}
