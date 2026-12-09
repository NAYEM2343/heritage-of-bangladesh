import { useCallback, useEffect, useState } from 'react';
import {
  fetchDestinationDivisions,
  fetchDistrictsByDivision,
  fetchHeritageByDivision,
} from '../../services/heritageService.js';
import { fetchDestinationsByDivision } from '../../services/tourismService.js';

const isAbort = (err, signal) => signal.aborted || err?.name === 'AbortError';

const normalizeSlug = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

/**
 * Resolves a division from :divisionSlug via GET /api/divisions, then
 * independently loads its districts, published heritage records, and
 * published tourist destinations.
 */
export default function useDivisionDetailData(divisionSlug) {
  const normalizedTargetSlug = normalizeSlug(divisionSlug);

  const [divisionState, setDivisionState] = useState({
    status: normalizedTargetSlug ? 'loading' : 'not_found',
    division: null,
    error: null,
  });
  const [divisionAttempt, setDivisionAttempt] = useState(0);

  const [districtsState, setDistrictsState] = useState({
    status: 'idle',
    items: [],
    total: null,
    error: null,
  });
  const [districtsAttempt, setDistrictsAttempt] = useState(0);

  const [heritageState, setHeritageState] = useState({
    status: 'idle',
    records: [],
    total: null,
    error: null,
  });
  const [heritageAttempt, setHeritageAttempt] = useState(0);

  const [destinationsState, setDestinationsState] = useState({
    status: 'idle',
    items: [],
    total: null,
    error: null,
  });
  const [destinationsAttempt, setDestinationsAttempt] = useState(0);

  useEffect(() => {
    if (!normalizedTargetSlug) {
      setDivisionState({ status: 'not_found', division: null, error: null });
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;

    setDivisionState({ status: 'loading', division: null, error: null });

    fetchDestinationDivisions({ signal })
      .then((divisions) => {
        if (signal.aborted) return;
        const matched = divisions.find(
          (item) => normalizeSlug(item.slug) === normalizedTargetSlug
        );
        if (!matched) {
          setDivisionState({ status: 'not_found', division: null, error: null });
          return;
        }
        setDivisionState({ status: 'ready', division: matched, error: null });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setDivisionState({
          status: 'error',
          division: null,
          error: 'Division directory could not be loaded.',
        });
      });

    return () => controller.abort();
  }, [normalizedTargetSlug, divisionAttempt]);

  const divisionId = divisionState.division?.id ?? null;

  useEffect(() => {
    if (!divisionId) {
      setDistrictsState({ status: 'idle', items: [], total: null, error: null });
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;

    setDistrictsState((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchDistrictsByDivision(divisionId, { signal })
      .then(({ districts, total }) => {
        if (signal.aborted) return;
        setDistrictsState({
          status: 'ready',
          items: districts,
          total,
          error: null,
        });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setDistrictsState({
          status: 'error',
          items: [],
          total: null,
          error: 'District records for this division are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [divisionId, districtsAttempt]);

  useEffect(() => {
    if (!divisionId) {
      setHeritageState({ status: 'idle', records: [], total: null, error: null });
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;

    setHeritageState((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchHeritageByDivision(divisionId, { signal })
      .then(({ records, total }) => {
        if (signal.aborted) return;
        setHeritageState({
          status: 'ready',
          records,
          total,
          error: null,
        });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setHeritageState({
          status: 'error',
          records: [],
          total: null,
          error: 'Heritage records for this division are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [divisionId, heritageAttempt]);

  useEffect(() => {
    if (!divisionId) {
      setDestinationsState({ status: 'idle', items: [], total: null, error: null });
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;

    setDestinationsState((prev) => ({ ...prev, status: 'loading', error: null }));

    fetchDestinationsByDivision(divisionId, { signal })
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
          error: 'Destinations for this division are currently unavailable.',
        });
      });

    return () => controller.abort();
  }, [divisionId, destinationsAttempt]);

  const reloadDivision = useCallback(() => setDivisionAttempt((n) => n + 1), []);
  const reloadDistricts = useCallback(() => setDistrictsAttempt((n) => n + 1), []);
  const reloadHeritage = useCallback(() => setHeritageAttempt((n) => n + 1), []);
  const reloadDestinations = useCallback(() => setDestinationsAttempt((n) => n + 1), []);

  return {
    divisionState,
    districtsState,
    heritageState,
    destinationsState,
    reloadDivision,
    reloadDistricts,
    reloadHeritage,
    reloadDestinations,
  };
}
