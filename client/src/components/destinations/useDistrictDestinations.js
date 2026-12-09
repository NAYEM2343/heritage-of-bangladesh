import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchDestinationById } from '../../services/tourismService';

const isAbort = (err, signal) => signal.aborted || err?.name === 'AbortError';

/**
 * Derives the selected district's tourism destinations from the shared
 * complete destination dataset and loads full destination details/gallery
 * via fetchDestinationById when a pin or destination is chosen.
 */
export default function useDistrictDestinations(
  districtId,
  selectedDestinationId,
  sharedDestinations = { status: 'loading', items: [], error: null }
) {
  const [detailState, setDetailState] = useState({
    status: 'idle',
    record: null,
    error: null,
  });
  const [detailAttempt, setDetailAttempt] = useState(0);

  const destinationsState = useMemo(() => {
    if (districtId === null || districtId === undefined) {
      return { status: 'idle', items: [], error: null };
    }

    if (sharedDestinations.status !== 'ready') {
      return {
        status:
          sharedDestinations.status === 'idle'
            ? 'loading'
            : sharedDestinations.status,
        items: [],
        error: sharedDestinations.error ?? null,
      };
    }

    const districtItems = sharedDestinations.items.filter(
      (dest) => dest.districtId === districtId
    );
    return {
      status: 'ready',
      items: districtItems,
      error: null,
    };
  }, [
    districtId,
    sharedDestinations.status,
    sharedDestinations.items,
    sharedDestinations.error,
  ]);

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

  const reloadDestinationDetail = useCallback(
    () => setDetailAttempt((n) => n + 1),
    []
  );

  return {
    destinationsState,
    destinationDetailState: detailState,
    reloadDestinationDetail,
  };
}
