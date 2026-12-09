import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';

const normalizeSlug = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

const VALID_VIEWS = new Set(['map', 'index']);

function resolveUrlSelections({ rawView, rawDivision, rawDistrict, divisions, districts }) {
  const cleanView = VALID_VIEWS.has(rawView) ? rawView : null;

  const divSlug = normalizeSlug(rawDivision);
  const distSlug = normalizeSlug(rawDistrict);

  const matchedDivision = divSlug
    ? divisions.find((d) => normalizeSlug(d.slug) === divSlug) ?? null
    : null;
  const matchedDistrict = distSlug
    ? districts.find((d) => normalizeSlug(d.slug) === distSlug) ?? null
    : null;

  if (matchedDivision) {
    const validDistrict =
      matchedDistrict && matchedDistrict.divisionId === matchedDivision.id
        ? matchedDistrict
        : null;

    return {
      view: cleanView ?? 'map',
      selectedDivision: matchedDivision,
      selectedDistrict: validDistrict,
      targetViewParam: cleanView,
      targetDivisionParam: matchedDivision.slug,
      targetDistrictParam: validDistrict ? validDistrict.slug : null,
    };
  }

  if (matchedDistrict) {
    const resolvedDivision =
      divisions.find((d) => d.id === matchedDistrict.divisionId) ?? null;

    return {
      view: cleanView ?? 'map',
      selectedDivision: resolvedDivision,
      selectedDistrict: matchedDistrict,
      targetViewParam: cleanView,
      targetDivisionParam: resolvedDivision ? resolvedDivision.slug : null,
      targetDistrictParam: matchedDistrict.slug,
    };
  }

  return {
    view: cleanView ?? 'map',
    selectedDivision: null,
    selectedDistrict: null,
    targetViewParam: cleanView,
    targetDivisionParam: null,
    targetDistrictParam: null,
  };
}

/**
 * Synchronizes /destinations view, division, and district query parameters
 * with React Router search params once core division & district lists are ready.
 */
export default function useDestinationsUrlState({
  divisions,
  districts,
  coreStatus,
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawView = searchParams.get('view');
  const rawDivision = searchParams.get('division');
  const rawDistrict = searchParams.get('district');

  const resolved = useMemo(() => {
    if (coreStatus !== 'ready') {
      return {
        view: VALID_VIEWS.has(rawView) ? rawView : 'map',
        selectedDivision: null,
        selectedDistrict: null,
        targetViewParam: VALID_VIEWS.has(rawView) ? rawView : null,
        targetDivisionParam: rawDivision,
        targetDistrictParam: rawDistrict,
      };
    }

    return resolveUrlSelections({
      rawView,
      rawDivision,
      rawDistrict,
      divisions,
      districts,
    });
  }, [coreStatus, rawView, rawDivision, rawDistrict, divisions, districts]);

  useEffect(() => {
    if (coreStatus !== 'ready') return;

    const next = new URLSearchParams(searchParams);

    if (resolved.targetViewParam) {
      next.set('view', resolved.targetViewParam);
    } else {
      next.delete('view');
    }

    if (resolved.targetDivisionParam) {
      next.set('division', resolved.targetDivisionParam);
    } else {
      next.delete('division');
    }

    if (resolved.targetDistrictParam) {
      next.set('district', resolved.targetDistrictParam);
    } else {
      next.delete('district');
    }

    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true, preventScrollReset: true });
    }
  }, [
    coreStatus,
    searchParams,
    resolved.targetViewParam,
    resolved.targetDivisionParam,
    resolved.targetDistrictParam,
    setSearchParams,
  ]);

  const selectDivision = useCallback(
    (division) => {
      const next = new URLSearchParams(searchParams);
      if (division?.slug) {
        next.set('division', division.slug);
      } else {
        next.delete('division');
      }
      next.delete('district');
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: false, preventScrollReset: true });
      }
    },
    [searchParams, setSearchParams]
  );

  const selectDistrict = useCallback(
    (districtInput) => {
      if (!districtInput) return;
      const matchedDistrict =
        districts.find((d) => d.id === districtInput.id) ??
        (districtInput.slug
          ? districts.find(
              (d) => normalizeSlug(d.slug) === normalizeSlug(districtInput.slug)
            )
          : null);

      if (!matchedDistrict?.slug) return;

      const matchedDivision =
        divisions.find((div) => div.id === matchedDistrict.divisionId) ?? null;

      const next = new URLSearchParams(searchParams);
      if (matchedDivision?.slug) {
        next.set('division', matchedDivision.slug);
      } else {
        next.delete('division');
      }
      next.set('district', matchedDistrict.slug);

      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: false, preventScrollReset: true });
      }
    },
    [districts, divisions, searchParams, setSearchParams]
  );

  const clearGeoSelection = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete('division');
    next.delete('district');
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: false, preventScrollReset: true });
    }
  }, [searchParams, setSearchParams]);

  const setViewMode = useCallback(
    (nextView) => {
      const next = new URLSearchParams(searchParams);
      if (VALID_VIEWS.has(nextView)) {
        next.set('view', nextView);
      } else {
        next.delete('view');
      }
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: false, preventScrollReset: true });
      }
    },
    [searchParams, setSearchParams]
  );

  const openMapAtDistrict = useCallback(
    (districtInput) => {
      if (!districtInput) return;
      const matchedDistrict =
        districts.find((d) => d.id === districtInput.id) ??
        (districtInput.slug
          ? districts.find(
              (d) => normalizeSlug(d.slug) === normalizeSlug(districtInput.slug)
            )
          : null);

      const next = new URLSearchParams(searchParams);
      next.set('view', 'map');

      if (matchedDistrict?.slug) {
        const matchedDivision =
          divisions.find((div) => div.id === matchedDistrict.divisionId) ?? null;
        if (matchedDivision?.slug) {
          next.set('division', matchedDivision.slug);
        } else {
          next.delete('division');
        }
        next.set('district', matchedDistrict.slug);
      }

      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: false, preventScrollReset: true });
      }
    },
    [districts, divisions, searchParams, setSearchParams]
  );

  return {
    view: resolved.view,
    selectedDivision: resolved.selectedDivision,
    selectedDistrict: resolved.selectedDistrict,
    selectDivision,
    selectDistrict,
    clearGeoSelection,
    setViewMode,
    openMapAtDistrict,
  };
}
