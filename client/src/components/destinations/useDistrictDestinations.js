import { useCallback, useEffect, useState } from 'react';
import {
  fetchDestinationById,
  fetchDestinationsByDistrict,
} from '../../services/tourismService';

const isAbort = (err, signal) => signal.aborted || err?.name === 'AbortError';

/**
 * Loads published tourism destinations for the selected district and,
 * when a pin or destination is chosen, fetches its full record details.
 */
export default function useDistrictDestinations(districtId, selectedDestinationId) {
  const [listState, setListState] = useState({
    status: 'idle',
    items: [],
    error: null,
  });
  const [listAttempt, setListAttempt] = useState(0);

  const [detailState, setDetailState] = useState({
    status: 'idle',
    record: null,
    error: null,
  });
  const [detailAttempt, setDetailAttempt] = useState(0);

  useEffect(() => {
    if (districtId === null || districtId === undefined) {
      setListState({ status: 'idle', items: [], error: null });
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;

    setListState({ status: 'loading', items: [], error: null });

    fetchDestinationsByDistrict(districtId, { signal })
      .then((items) => {
        if (signal.aborted) return;
        setListState({ status: 'ready', items, error: null });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setListState({
          status: 'error',
          items: [],
          error: err?.message || 'Tourism destinations could not be loaded.',
        });
      });

    return () => controller.abort();
  }, [districtId, listAttempt]);

  useEffect(() => {
    if (selectedDestinationId === null || selectedDestinationId === undefined) {
      setDetailState({ status: 'idle', record: null, error: null });
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;

    setDetailState((prev) => ({
      status: 'loading',
      record: prev.record?.id === selectedDestinationId ? prev.record : null,
      error: null,
    }));

    fetchDestinationById(selectedDestinationId, { signal })
      .then((record) => {
        if (signal.aborted) return;
        setDetailState({ status: 'ready', record, error: null });
      })
      .catch((err) => {
        if (isAbort(err, signal)) return;
        setDetailState({
          status: 'error',
          record: null,
          error: err?.message || 'Destination details could not be loaded.',
        });
      });

    return () => controller.abort();
  }, [selectedDestinationId, detailAttempt]);

  const reloadDestinations = useCallback(() => setListAttempt((n) => n + 1), []);
  const reloadDestinationDetail = useCallback(() => setDetailAttempt((n) => n + 1), []);

  return {
    destinationsState: listState,
    destinationDetailState: detailState,
    reloadDestinations,
    reloadDestinationDetail,
  };
}
