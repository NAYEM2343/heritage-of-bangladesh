import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAllHeritageRecords,
  fetchDestinationDivisions,
  fetchHeritageCategories,
} from '../../services/heritageService.js';
import { fetchDestinationsPreview } from '../../services/tourismService.js';

const isAbort = (err, signal) => signal.aborted || err?.name === 'AbortError';

function normalizeCategory(raw) {
  if (!raw || raw.id == null || !raw.name) return null;
  const parsedCount = Number(raw.published_count);
  return {
    id: Number(raw.id),
    name: String(raw.name).trim(),
    slug: typeof raw.slug === 'string' ? raw.slug.trim() : null,
    description: typeof raw.description === 'string' && raw.description.trim()
      ? raw.description.trim()
      : null,
    publishedCount: Number.isFinite(parsedCount) ? parsedCount : null,
  };
}

/**
 * Coordinates the four live homepage API reads (heritage archive, divisions,
 * heritage categories, and published destinations) with independent retry
 * handlers and zero duplicate requests across sections.
 */
export default function useHomeData() {
  const [heritage, setHeritage] = useState({
    status: 'loading',
    records: [],
    pagination: { total: null, limit: 100, offset: 0 },
    isComplete: false,
    error: null,
  });
  const [heritageAttempt, setHeritageAttempt] = useState(0);
  const [heritageOffset, setHeritageOffset] = useState(0);

  const [divisionsState, setDivisionsState] = useState({
    status: 'loading',
    items: [],
    error: null,
  });
  const [divisionsAttempt, setDivisionsAttempt] = useState(0);

  const [categoriesState, setCategoriesState] = useState({
    status: 'loading',
    items: [],
    error: null,
  });
  const [categoriesAttempt, setCategoriesAttempt] = useState(0);

  const [destinationsState, setDestinationsState] = useState({
    status: 'loading',
    items: [],
    total: null,
    error: null,
  });
  const [destinationsAttempt, setDestinationsAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setHeritage((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchAllHeritageRecords({
      sort: 'oldest',
      signal,
    })
      .then((records) => {
        if (signal.aborted) return;
        setHeritage({
          status: 'ready',
          records,
          pagination: { total: records.length, limit: 100, offset: 0 },
          isComplete: true,
          error: null,
        });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setHeritage({
          status: 'error',
          records: [],
          pagination: { total: null, limit: 100, offset: 0 },
          isComplete: false,
          error: 'Heritage archive records are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [heritageAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setDivisionsState((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchDestinationDivisions({ signal })
      .then((items) => {
        if (signal.aborted) return;
        setDivisionsState({ status: 'ready', items, error: null });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setDivisionsState({
          status: 'error',
          items: [],
          error: 'Regional division records are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [divisionsAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setCategoriesState((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchHeritageCategories({ signal })
      .then((rawCategories) => {
        if (signal.aborted) return;
        const items = rawCategories.map(normalizeCategory).filter(Boolean);
        setCategoriesState({ status: 'ready', items, error: null });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setCategoriesState({
          status: 'error',
          items: [],
          error: 'Heritage categories are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [categoriesAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setDestinationsState((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchDestinationsPreview({ limit: 12, offset: 0, signal })
      .then(({ destinations, total }) => {
        if (signal.aborted) return;
        setDestinationsState({
          status: 'ready',
          items: destinations,
          total,
          error: null,
        });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setDestinationsState({
          status: 'error',
          items: [],
          total: null,
          error: 'Destination previews are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [destinationsAttempt]);

  const districtsTotal = useMemo(() => {
    if (divisionsState.status !== 'ready' || divisionsState.items.length === 0) {
      return null;
    }
    let sum = 0;
    for (const div of divisionsState.items) {
      if (div.districtCount === null || div.districtCount === undefined) {
        return null;
      }
      sum += div.districtCount;
    }
    return sum;
  }, [divisionsState]);

  const heritageArchive = useMemo(() => {
    if (heritage.status !== 'ready') return heritage;
    const total = heritage.records.length;
    const limit = 100;
    const safeOffset = Math.max(0, Math.min(heritageOffset, total));
    return {
      ...heritage,
      records: heritage.records.slice(safeOffset, safeOffset + limit),
      pagination: { total, limit, offset: safeOffset },
    };
  }, [heritage, heritageOffset]);

  const reloadHeritage = useCallback(() => setHeritageAttempt((n) => n + 1), []);
  const reloadDivisions = useCallback(() => setDivisionsAttempt((n) => n + 1), []);
  const reloadCategories = useCallback(() => setCategoriesAttempt((n) => n + 1), []);
  const reloadDestinations = useCallback(() => setDestinationsAttempt((n) => n + 1), []);

  return {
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
  };
}
