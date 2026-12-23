import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Check, MapPin, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import {
  addVisitedDistrict,
  fetchVisitedDistricts,
  removeVisitedDistrict,
} from '../services/visitedService.js';
import {
  fetchDestinationDistricts,
  fetchDestinationDivisions,
} from '../services/heritageService.js';
import VisitedDistrictMap from '../components/visited/VisitedDistrictMap.jsx';
import Button from '../components/ui/Button.jsx';
import ArchivalCountUp from '../components/motion/ArchivalCountUp.jsx';
import './VisitedDistrictsPage.css';

const FILTER_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'VISITED', label: 'Visited' },
  { id: 'UNVISITED', label: 'Not Visited' },
];

function formatDateValue(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value.trim())) {
    const [y, m, d] = value.trim().slice(0, 10).split('-').map(Number);
    const parsed = new Date(Date.UTC(y, m - 1, d));
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });
    }
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function VisitedDistrictsPage() {
  const { updateUser } = useAuth();

  const [visitedEntries, setVisitedEntries] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [totalDistricts, setTotalDistricts] = useState(64);
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');

  const [selectedDistrictId, setSelectedDistrictId] = useState(null);
  const [statusTab, setStatusTab] = useState('ALL');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const [visitedDate, setVisitedDate] = useState('');
  const [note, setNote] = useState('');
  const [isMutating, setIsMutating] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadPassport = useCallback(
    async (signal) => {
      setLoadState('loading');
      setLoadError('');
      try {
        const [visitedRes, districtRows, divisionRows] = await Promise.all([
          fetchVisitedDistricts({ signal }),
          fetchDestinationDistricts({ signal }),
          fetchDestinationDivisions({ signal }),
        ]);
        if (signal?.aborted) return;

        const safeDistricts = Array.isArray(districtRows) ? districtRows : [];
        const safeDivisions = Array.isArray(divisionRows) ? divisionRows : [];
        setVisitedEntries(visitedRes.visited);
        setTotalDistricts(
          visitedRes.summary?.total_districts || safeDistricts.length || 64
        );
        setDistricts(safeDistricts);
        setDivisions(safeDivisions);
        updateUser({ visited_districts_count: visitedRes.visited.length });
        setSelectedDistrictId((prev) => {
          if (prev && safeDistricts.some((d) => d.id === prev)) return prev;
          return visitedRes.visited[0]?.district_id ?? safeDistricts[0]?.id ?? null;
        });
        setLoadState('ready');
      } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError') return;
        setLoadError(error?.message || 'Unable to load your visited districts passport.');
        setLoadState('error');
      }
    },
    [updateUser]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadPassport(controller.signal);
    return () => controller.abort();
  }, [loadPassport]);

  const visitedByDistrictId = useMemo(() => {
    const map = new Map();
    for (const entry of visitedEntries) {
      map.set(Number(entry.district_id), entry);
    }
    return map;
  }, [visitedEntries]);

  const visitedIds = useMemo(
    () => new Set(visitedByDistrictId.keys()),
    [visitedByDistrictId]
  );

  const sortedDistricts = useMemo(
    () =>
      [...districts].sort((a, b) =>
        a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
      ),
    [districts]
  );

  const divisionStats = useMemo(() => {
    const statsById = new Map();
    for (const div of divisions) {
      statsById.set(div.id, {
        id: div.id,
        name: div.name,
        total: 0,
        visited: 0,
      });
    }
    for (const d of districts) {
      if (!statsById.has(d.divisionId)) {
        statsById.set(d.divisionId, {
          id: d.divisionId,
          name: d.divisionName || 'Division',
          total: 0,
          visited: 0,
        });
      }
      const stat = statsById.get(d.divisionId);
      stat.total += 1;
      if (visitedIds.has(d.id)) {
        stat.visited += 1;
      }
    }
    return [...statsById.values()].sort((a, b) =>
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
    );
  }, [divisions, districts, visitedIds]);

  const activeDivisionDistrictIds = useMemo(() => {
    if (!divisionFilter) return null;
    const targetId = Number(divisionFilter);
    const set = new Set();
    for (const d of districts) {
      if (d.divisionId === targetId) set.add(d.id);
    }
    return set;
  }, [districts, divisionFilter]);

  const filteredDistricts = useMemo(() => {
    const needle = searchInput.trim().toLowerCase();
    return sortedDistricts.filter((district) => {
      const isVisited = visitedIds.has(district.id);
      if (statusTab === 'VISITED' && !isVisited) return false;
      if (statusTab === 'UNVISITED' && isVisited) return false;
      if (divisionFilter && district.divisionId !== Number(divisionFilter)) {
        return false;
      }
      if (needle) {
        const matchesName = district.name.toLowerCase().includes(needle);
        const matchesDivision = (district.divisionName || '').toLowerCase().includes(needle);
        if (!matchesName && !matchesDivision) return false;
      }
      return true;
    });
  }, [sortedDistricts, visitedIds, statusTab, divisionFilter, searchInput]);

  const selectedDistrict = useMemo(
    () => districts.find((d) => d.id === Number(selectedDistrictId)) || null,
    [districts, selectedDistrictId]
  );

  const selectedVisitedEntry = selectedDistrict
    ? visitedByDistrictId.get(selectedDistrict.id) || null
    : null;

  const visitedCount = visitedEntries.length;
  const effectiveTotal = totalDistricts || districts.length || 64;
  const completionPercent =
    effectiveTotal > 0
      ? Number(((visitedCount / effectiveTotal) * 100).toFixed(1))
      : 0;

  function handleSelectDistrict(districtId) {
    setSelectedDistrictId(Number(districtId));
    setConfirmRemoveId(null);
    setVisitedDate('');
    setNote('');
    setFeedback({ type: '', message: '' });
  }

  async function handleMarkVisited(event) {
    event.preventDefault();
    if (!selectedDistrict || isMutating) return;

    const cleanNote = note.trim();
    if (cleanNote.length > 255) {
      setFeedback({ type: 'error', message: 'Note must not exceed 255 characters.' });
      return;
    }

    setIsMutating(true);
    setFeedback({ type: '', message: '' });
    try {
      const record = await addVisitedDistrict({
        district_id: selectedDistrict.id,
        visited_date: visitedDate,
        note: cleanNote,
      });
      if (record) {
        setVisitedEntries((prev) => {
          const next = [record, ...prev.filter((item) => Number(item.district_id) !== Number(record.district_id))];
          updateUser({ visited_districts_count: next.length });
          return next;
        });
      }
      setVisitedDate('');
      setNote('');
      setFeedback({
        type: 'success',
        message: `${selectedDistrict.name} added to your visited districts passport.`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error?.message || 'Unable to mark district as visited.',
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleRemoveVisited(districtId) {
    if (isMutating) return;
    setIsMutating(true);
    setFeedback({ type: '', message: '' });
    try {
      await removeVisitedDistrict(districtId);
      const removedName = districts.find((d) => d.id === Number(districtId))?.name || 'District';
      setVisitedEntries((prev) => {
        const next = prev.filter((item) => Number(item.district_id) !== Number(districtId));
        updateUser({ visited_districts_count: next.length });
        return next;
      });
      setConfirmRemoveId(null);
      setFeedback({
        type: 'success',
        message: `${removedName} removed from your visited districts passport.`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error?.message || 'Unable to remove visited district.',
      });
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <section className="hb-visited-page" aria-labelledby="visited-passport-heading">
      <div className="hb-visited-page__container">
        <div className="hb-visited-back">
          <Link to="/profile" className="hb-visited-back__link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Profile</span>
          </Link>
        </div>

        <header className="hb-visited-header">
          <div className="hb-visited-header__copy">
            <h1 id="visited-passport-heading" className="hb-h1 hb-visited-header__title">
              64-District Travel Passport
            </h1>
            <p className="hb-prose hb-visited-header__subtitle">
              Track every district you have explored across Bangladesh. Select a
              district on the map or from the directory to log a visit date and
              personal note.
            </p>
          </div>

          <div className="hb-visited-summary-card">
            <div className="hb-visited-summary-card__top">
              <span className="hb-mono">Passport Progress</span>
              <span className="hb-visited-summary-card__pct">{completionPercent}%</span>
            </div>
            <p className="hb-visited-summary-card__count">
              <ArchivalCountUp value={visitedCount} /> / <ArchivalCountUp value={effectiveTotal} /> Districts
            </p>
            <div
              className="hb-visited-progress-track"
              role="progressbar"
              aria-label="Overall visited districts progress"
              aria-valuenow={visitedCount}
              aria-valuemin={0}
              aria-valuemax={effectiveTotal}
            >
              <div
                className="hb-visited-progress-fill"
                style={{ width: `${Math.min(100, completionPercent)}%` }}
              />
            </div>
          </div>
        </header>

        {loadState === 'loading' && (
          <div className="hb-visited-state" role="status">
            Loading your 64-district passport…
          </div>
        )}

        {loadState === 'error' && (
          <div className="hb-visited-state hb-visited-state--error" role="alert">
            <p>{loadError}</p>
            <Button type="button" variant="brand" onClick={() => loadPassport()}>
              Retry
            </Button>
          </div>
        )}

        {loadState === 'ready' && (
          <>
            <div className="hb-visited-divisions" aria-label="Filter by division progress">
              {divisionStats.map((stat) => {
                const isSelected = divisionFilter === String(stat.id);
                const pct = stat.total > 0 ? Math.round((stat.visited / stat.total) * 100) : 0;
                return (
                  <button
                    key={stat.id}
                    type="button"
                    className={`hb-visited-div-btn${
                      isSelected ? ' hb-visited-div-btn--active' : ''
                    }`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      setDivisionFilter((prev) => (prev === String(stat.id) ? '' : String(stat.id)))
                    }
                  >
                    <div className="hb-visited-div-btn__top">
                      <span className="hb-visited-div-btn__name">{stat.name}</span>
                      <span className="hb-mono hb-visited-div-btn__count">
                        {stat.visited}/{stat.total}
                      </span>
                    </div>
                    <div className="hb-visited-div-btn__track" aria-hidden="true">
                      <div
                        className="hb-visited-div-btn__fill"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hb-visited-workspace">
              <div className="hb-visited-map-panel">
                <VisitedDistrictMap
                  visitedIds={visitedIds}
                  selectedDistrictId={selectedDistrictId}
                  activeDivisionDistrictIds={activeDivisionDistrictIds}
                  onDistrictSelect={handleSelectDistrict}
                />
              </div>

              <div className="hb-visited-side">
                <div className="hb-visited-action-card">
                  <div aria-live="polite">
                    {feedback.message && (
                      <div
                        className={`hb-visited-feedback hb-visited-feedback--${feedback.type}`}
                        role={feedback.type === 'error' ? 'alert' : 'status'}
                      >
                        {feedback.message}
                      </div>
                    )}
                  </div>

                  {selectedDistrict ? (
                    <>
                      <div className="hb-visited-action-card__head">
                        <div>
                          <p className="hb-mono hb-visited-action-card__division">
                            {selectedDistrict.divisionName || 'Bangladesh'}
                          </p>
                          <h2 className="hb-h2 hb-visited-action-card__title">
                            {selectedDistrict.name}
                          </h2>
                        </div>
                        <span
                          className={`hb-visited-badge${
                            selectedVisitedEntry ? ' hb-visited-badge--visited' : ''
                          }`}
                        >
                          {selectedVisitedEntry ? (
                            <>
                              <Check size={14} aria-hidden="true" />
                              <span>Visited</span>
                            </>
                          ) : (
                            <>
                              <MapPin size={14} aria-hidden="true" />
                              <span>Not Visited</span>
                            </>
                          )}
                        </span>
                      </div>

                      {selectedVisitedEntry ? (
                        <div className="hb-visited-entry">
                          <dl className="hb-visited-entry__meta">
                            <div>
                              <dt className="hb-mono hb-visited-entry__label">Visit Date</dt>
                              <dd className="hb-visited-entry__value">
                                {selectedVisitedEntry.visited_date
                                  ? formatDateValue(selectedVisitedEntry.visited_date)
                                  : 'Not recorded'}
                              </dd>
                            </div>
                            <div>
                              <dt className="hb-mono hb-visited-entry__label">Logged On</dt>
                              <dd className="hb-visited-entry__value">
                                {formatDateValue(selectedVisitedEntry.created_at) || 'Unavailable'}
                              </dd>
                            </div>
                          </dl>

                          {selectedVisitedEntry.note && (
                            <div className="hb-visited-entry__note">
                              <span className="hb-mono hb-visited-entry__label">Travel Note</span>
                              <p className="hb-visited-entry__note-text">
                                {selectedVisitedEntry.note}
                              </p>
                            </div>
                          )}

                          <div className="hb-visited-entry__actions">
                            {confirmRemoveId === selectedDistrict.id ? (
                              <>
                                <Button
                                  type="button"
                                  variant="primary"
                                  disabled={isMutating}
                                  onClick={() => handleRemoveVisited(selectedDistrict.id)}
                                >
                                  {isMutating ? 'Removing…' : 'Confirm Removal'}
                                </Button>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  disabled={isMutating}
                                  onClick={() => setConfirmRemoveId(null)}
                                >
                                  Cancel
                                </Button>
                              </>
                            ) : (
                              <Button
                                type="button"
                                variant="secondary"
                                disabled={isMutating}
                                onClick={() => setConfirmRemoveId(selectedDistrict.id)}
                              >
                                <Trash2 size={16} aria-hidden="true" />
                                <span>Remove from Passport</span>
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <form className="hb-visited-form" onSubmit={handleMarkVisited}>
                          <div className="hb-visited-form__field">
                            <label htmlFor="visited-date-input" className="hb-visited-form__label">
                              Visit Date (optional)
                            </label>
                            <input
                              id="visited-date-input"
                              type="date"
                              className="hb-visited-form__input"
                              value={visitedDate}
                              onChange={(e) => setVisitedDate(e.target.value)}
                              disabled={isMutating}
                            />
                          </div>

                          <div className="hb-visited-form__field">
                            <div className="hb-visited-form__label-row">
                              <label htmlFor="visited-note-input" className="hb-visited-form__label">
                                Personal Note (optional)
                              </label>
                              <span className="hb-mono hb-visited-form__counter">
                                {note.length} / 255
                              </span>
                            </div>
                            <textarea
                              id="visited-note-input"
                              rows={3}
                              maxLength={255}
                              placeholder="Memorable site, dish, or journey note…"
                              className="hb-visited-form__textarea"
                              value={note}
                              onChange={(e) => setNote(e.target.value)}
                              disabled={isMutating}
                            />
                          </div>

                          <Button type="submit" variant="brand" disabled={isMutating}>
                            {isMutating ? 'Saving…' : `Mark ${selectedDistrict.name} Visited`}
                          </Button>
                        </form>
                      )}
                    </>
                  ) : (
                    <p className="hb-prose">
                      Select a district on the map or from the list below to log a visit.
                    </p>
                  )}
                </div>

                <div className="hb-visited-directory">
                  <div className="hb-visited-directory__controls">
                    <div
                      className="hb-visited-tabs"
                      role="tablist"
                      aria-label="Filter districts by visited status"
                    >
                      {FILTER_TABS.map((tab) => {
                        const isActive = statusTab === tab.id;
                        const count =
                          tab.id === 'ALL'
                            ? districts.length
                            : tab.id === 'VISITED'
                            ? visitedCount
                            : Math.max(0, districts.length - visitedCount);
                        return (
                          <button
                            key={tab.id}
                            id={`visited-tab-${tab.id.toLowerCase()}`}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            aria-controls="visited-directory-panel"
                            className={`hb-visited-tab${
                              isActive ? ' hb-visited-tab--active' : ''
                            }`}
                            onClick={() => setStatusTab(tab.id)}
                          >
                            {tab.label} ({count})
                          </button>
                        );
                      })}
                    </div>

                    <div className="hb-visited-filters">
                      <div className="hb-visited-filter-field">
                        <label htmlFor="visited-search" className="hb-visited__sr-only">
                          Search districts
                        </label>
                        <input
                          id="visited-search"
                          type="search"
                          aria-label="Search districts"
                          placeholder="Search districts…"
                          className="hb-visited-form__input"
                          value={searchInput}
                          onChange={(e) => setSearchInput(e.target.value)}
                        />
                      </div>

                      <div className="hb-visited-filter-field">
                        <label htmlFor="visited-division-select" className="hb-visited__sr-only">
                          Filter by division
                        </label>
                        <select
                          id="visited-division-select"
                          aria-label="Filter by division"
                          className="hb-visited-form__select"
                          value={divisionFilter}
                          onChange={(e) => setDivisionFilter(e.target.value)}
                        >
                          <option value="">All Divisions</option>
                          {divisionStats.map((stat) => (
                            <option key={stat.id} value={String(stat.id)}>
                              {stat.name} ({stat.visited}/{stat.total})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div
                    id="visited-directory-panel"
                    role="tabpanel"
                    aria-labelledby={`visited-tab-${statusTab.toLowerCase()}`}
                  >
                    {filteredDistricts.length === 0 ? (
                      <div className="hb-visited-directory__empty" role="status">
                        No districts match the active filter.
                      </div>
                    ) : (
                      <div
                        className="hb-visited-list"
                        role="list"
                        aria-label="Districts directory"
                      >
                        {filteredDistricts.map((district) => {
                          const entry = visitedByDistrictId.get(district.id);
                          const isSelected = district.id === Number(selectedDistrictId);
                          return (
                            <div key={district.id} role="listitem">
                              <button
                                type="button"
                                className={`hb-visited-item${
                                  entry ? ' hb-visited-item--visited' : ''
                                }${isSelected ? ' hb-visited-item--selected' : ''}`}
                                aria-current={isSelected ? 'true' : undefined}
                                onClick={() => handleSelectDistrict(district.id)}
                              >
                                <div className="hb-visited-item__info">
                                  <span className="hb-visited-item__name">{district.name}</span>
                                  <span className="hb-mono hb-visited-item__division">
                                    {district.divisionName}
                                  </span>
                                </div>
                                <span className="hb-mono hb-visited-item__status">
                                  {entry
                                    ? entry.visited_date
                                      ? formatDateValue(entry.visited_date)
                                      : 'Visited'
                                    : 'Unvisited'}
                                </span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
