import { useCallback, useEffect, useState } from 'react';
import {
  fetchDestinationDivisions,
  fetchHeritageCategories,
  fetchHeritageCatalogPage,
} from '../../services/heritageService.js';

const isAbort = (err, signal) => signal.aborted || err?.name === 'AbortError';

function normalizeCategory(raw) {
  if (!raw || raw.id == null || !raw.name) return null;
  const parsedCount = Number(raw.published_count);
  return {
    id: Number(raw.id),
    name: String(raw.name).trim(),
    slug: typeof raw.slug === 'string' ? raw.slug.trim() : null,
    description:
      typeof raw.description === 'string' && raw.description.trim()
        ? raw.description.trim()
        : null,
    publishedCount: Number.isFinite(parsedCount) ? parsedCount : null,
  };
}

/**
 * Loads live published heritage records, categories, and divisions for /discover
 * using a single coordinated fetch pass per slice with independent retry handlers.
 */
export default function useDiscoverData() {
  const [heritage, setHeritage] = useState({
    status: 'loading',
    records: [],
    isComplete: false,
    error: null,
  });
  const [heritageAttempt, setHeritageAttempt] = useState(0);

  const [categoriesState, setCategoriesState] = useState({
    status: 'loading',
    items: [],
    error: null,
  });
  const [categoriesAttempt, setCategoriesAttempt] = useState(0);

  const [divisionsState, setDivisionsState] = useState({
    status: 'loading',
    items: [],
    error: null,
  });
  const [divisionsAttempt, setDivisionsAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setHeritage((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchHeritageCatalogPage({ limit: 100, offset: 0, sort: 'oldest', signal })
      .then(({ records, isComplete }) => {
        if (signal.aborted) return;
        setHeritage({ status: 'ready', records, isComplete, error: null });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setHeritage({
          status: 'error',
          records: [],
          isComplete: false,
          error: 'Published heritage entries are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [heritageAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setCategoriesState((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchHeritageCategories({ signal })
      .then((rows) => {
        if (signal.aborted) return;
        const items = rows.map(normalizeCategory).filter(Boolean);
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
          error: 'Regional divisions are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [divisionsAttempt]);

  const reloadHeritage = useCallback(() => setHeritageAttempt((n) => n + 1), []);
  const reloadCategories = useCallback(() => setCategoriesAttempt((n) => n + 1), []);
  const reloadDivisions = useCallback(() => setDivisionsAttempt((n) => n + 1), []);

  return {
    heritage,
    categoriesState,
    divisionsState,
    reloadHeritage,
    reloadCategories,
    reloadDivisions,
  };
}
