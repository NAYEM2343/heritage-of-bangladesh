import { useCallback, useEffect, useState } from 'react';
import {
  fetchAllHeritageRecords,
  fetchDestinationDistricts,
  fetchDestinationDivisions,
} from '../../services/heritageService';
import { fetchAllPublishedDestinations } from '../../services/tourismService';

const isAbort = (err, signal) => signal.aborted || err?.name === 'AbortError';

/**
 * Independent loaders for the Destinations experience:
 * - core: districts + divisions (retry with reloadCore)
 * - heritage: published heritage records (retry with reloadHeritage)
 * - destinations: complete published destinations catalog (retry with reloadDestinations)
 * Each loader maintains its own attempt counter, AbortController, and state.
 */
export default function useDestinationsData() {
  const [core, setCore] = useState({
    status: 'loading',
    districts: [],
    divisions: [],
    error: null,
  });
  const [heritage, setHeritage] = useState({
    status: 'loading',
    records: [],
    error: null,
  });
  const [destinations, setDestinations] = useState({
    status: 'loading',
    items: [],
    total: null,
    error: null,
  });

  const [coreAttempt, setCoreAttempt] = useState(0);
  const [heritageAttempt, setHeritageAttempt] = useState(0);
  const [destinationsAttempt, setDestinationsAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setCore((s) => ({ ...s, status: 'loading', error: null }));

    Promise.all([
      fetchDestinationDistricts({ signal }),
      fetchDestinationDivisions({ signal }),
    ])
      .then(([districts, divisions]) => {
        if (signal.aborted) return;
        setCore({ status: 'ready', districts, divisions, error: null });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setCore({
          status: 'error',
          districts: [],
          divisions: [],
          error: err?.message || 'Districts could not be loaded.',
        });
      });

    return () => controller.abort();
  }, [coreAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setHeritage((s) => ({ ...s, status: 'loading', error: null }));

    fetchAllHeritageRecords({ signal })
      .then((records) => {
        if (signal.aborted) return;
        setHeritage({ status: 'ready', records, error: null });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setHeritage({
          status: 'error',
          records: [],
          error: err?.message || 'Heritage records could not be loaded.',
        });
      });

    return () => controller.abort();
  }, [heritageAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setDestinations((s) => ({ ...s, status: 'loading', error: null }));

    fetchAllPublishedDestinations({ signal })
      .then(({ destinations: items, total }) => {
        if (signal.aborted) return;
        setDestinations({ status: 'ready', items, total, error: null });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setDestinations({
          status: 'error',
          items: [],
          total: null,
          error: err?.message || 'Tourism destinations could not be loaded.',
        });
      });

    return () => controller.abort();
  }, [destinationsAttempt]);

  const reloadCore = useCallback(() => setCoreAttempt((n) => n + 1), []);
  const reloadHeritage = useCallback(() => setHeritageAttempt((n) => n + 1), []);
  const reloadDestinations = useCallback(() => setDestinationsAttempt((n) => n + 1), []);

  return {
    ...core,
    heritage,
    destinations,
    reloadCore,
    reloadHeritage,
    reloadDestinations,
  };
}
