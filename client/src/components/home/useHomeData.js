import { useCallback, useEffect, useState } from 'react';
import {
  fetchDestinationDistricts,
  fetchDestinationDivisions,
  fetchHeritageCategories,
  fetchHeritageCatalogPage,
} from '../../services/heritageService.js';
import { fetchDestinationsPreview } from '../../services/tourismService.js';

const isAbort = (err, signal) => signal.aborted || err?.name === 'AbortError';

/**
 * Loads live homepage archive, region, taxonomy, and destination totals
 * without duplicating API requests across sections.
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

  const [districtsTotal, setDistrictsTotal] = useState(null);
  const [categoriesTotal, setCategoriesTotal] = useState(null);
  const [destinationsPreview, setDestinationsPreview] = useState({
    total: null,
    items: [],
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setHeritage((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchHeritageCatalogPage({
      limit: 100,
      offset: heritageOffset,
      sort: 'oldest',
      signal,
    })
      .then(({ records, pagination, isComplete }) => {
        if (signal.aborted) return;
        setHeritage({
          status: 'ready',
          records,
          pagination,
          isComplete,
          error: null,
        });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setHeritage({
          status: 'error',
          records: [],
          pagination: { total: null, limit: 100, offset: heritageOffset },
          isComplete: false,
          error: 'Archive entries are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [heritageAttempt, heritageOffset]);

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
          error: 'Regional directory is currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [divisionsAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetchDestinationDistricts({ signal })
      .then((list) => {
        if (!signal.aborted && Array.isArray(list)) {
          setDistrictsTotal(list.length);
        }
      })
      .catch(() => {});

    fetchHeritageCategories({ signal })
      .then((cats) => {
        if (!signal.aborted && Array.isArray(cats)) {
          setCategoriesTotal(cats.length);
        }
      })
      .catch(() => {});

    fetchDestinationsPreview({ limit: 10, offset: 0, signal })
      .then(({ destinations, total }) => {
        if (!signal.aborted) {
          setDestinationsPreview({ total, items: destinations });
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const reloadHeritage = useCallback(() => setHeritageAttempt((n) => n + 1), []);
  const reloadDivisions = useCallback(() => setDivisionsAttempt((n) => n + 1), []);

  return {
    heritage,
    heritageOffset,
    setHeritageOffset,
    divisionsState,
    districtsTotal,
    categoriesTotal,
    destinationsPreview,
    reloadHeritage,
    reloadDivisions,
  };
}
