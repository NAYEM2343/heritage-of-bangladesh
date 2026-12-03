import { useCallback, useEffect, useState } from 'react';
import {
  fetchDestinationDistricts,
  fetchDestinationDivisions,
  fetchAllHeritageRecords,
} from '../../services/heritageService';

const isAbort = (err, signal) => signal.aborted || err?.name === 'AbortError';

/**
 * Two independent loaders:
 * - core: districts + divisions (retry with reloadCore)
 * - heritage: published heritage records (retry with reloadHeritage)
 * Each has its own attempt counter, effect, AbortController and state, so
 * retrying one never touches the other. A request that is aborted or
 * superseded can no longer update state.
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
  const [coreAttempt, setCoreAttempt] = useState(0);
  const [heritageAttempt, setHeritageAttempt] = useState(0);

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

  const reloadCore = useCallback(() => setCoreAttempt((n) => n + 1), []);
  const reloadHeritage = useCallback(() => setHeritageAttempt((n) => n + 1), []);

  return { ...core, heritage, reloadCore, reloadHeritage };
}
