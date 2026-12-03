import { useMemo, useState } from 'react';
import './DistrictSelector.css';

function buildGroups(districts, divisions) {
  const byDivision = new Map();
  districts.forEach((district) => {
    const key = String(district.divisionId);
    if (!byDivision.has(key)) {
      byDivision.set(key, {
        key,
        name: district.divisionName || 'Other',
        districts: [],
      });
    }
    byDivision.get(key).districts.push(district);
  });

  const ordered = [];
  divisions.forEach((division) => {
    const group = byDivision.get(String(division.id));
    if (group) {
      ordered.push({ ...group, name: division.name || group.name });
      byDivision.delete(group.key);
    }
  });
  // Any district whose division is missing from the divisions list.
  byDivision.forEach((group) => ordered.push(group));

  ordered.forEach((group) =>
    group.districts.sort((a, b) => a.name.localeCompare(b.name)),
  );
  return ordered;
}

export default function DistrictSelector({
  districts,
  divisions,
  status,
  error,
  onRetry,
  selectedId,
  onSelect,
}) {
  const [activeDivision, setActiveDivision] = useState('all');

  const groups = useMemo(
    () => buildGroups(districts, divisions),
    [districts, divisions],
  );
  const visibleGroups =
    activeDivision === 'all'
      ? groups
      : groups.filter((group) => group.key === activeDivision);

  let body;
  if (status === 'loading') {
    body = (
      <p className="dest-selector__state" role="status">
        Loading districts…
      </p>
    );
  } else if (status === 'error') {
    body = (
      <div className="dest-selector__state" role="alert">
        <p>{error || 'Districts could not be loaded.'}</p>
        <button type="button" className="dest-selector__retry" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  } else if (districts.length === 0) {
    body = <p className="dest-selector__state">No districts are available yet.</p>;
  } else {
    body = (
      <>
        <div
          className="dest-selector__filters"
          role="group"
          aria-label="Filter districts by division"
        >
          <button
            type="button"
            className="dest-selector__filter"
            aria-pressed={activeDivision === 'all'}
            onClick={() => setActiveDivision('all')}
          >
            All divisions
          </button>
          {groups.map((group) => (
            <button
              key={group.key}
              type="button"
              className="dest-selector__filter"
              aria-pressed={activeDivision === group.key}
              onClick={() => setActiveDivision(group.key)}
            >
              {group.name}
            </button>
          ))}
        </div>

        {visibleGroups.map((group) => (
          <section
            key={group.key}
            className="dest-selector__group"
            aria-labelledby={`dest-division-${group.key}`}
          >
            <h3 id={`dest-division-${group.key}`} className="dest-selector__group-title">
              {group.name}{' '}
              <span className="dest-selector__group-count">
                ({group.districts.length})
              </span>
            </h3>
            <ul className="dest-selector__list">
              {group.districts.map((district) => (
                <li key={district.id}>
                  <button
                    type="button"
                    className="dest-selector__district"
                    aria-pressed={district.id === selectedId}
                    onClick={() => onSelect(district.id)}
                  >
                    <span className="dest-selector__district-name">{district.name}</span>
                    {district.heritageCount > 0 ? (
                      <>
                        <span className="dest-selector__badge" aria-hidden="true">
                          {district.heritageCount}
                        </span>
                        <span className="dest-sr-only">
                          {district.heritageCount} heritage records
                        </span>
                      </>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </>
    );
  }

  return (
    <section className="dest-selector" aria-labelledby="dest-selector-title">
      <h2 id="dest-selector-title" className="dest-selector__title">
        Explore 64 Districts
      </h2>
      {status === 'ready' && districts.length > 0 ? (
        <p className="dest-selector__intro">
          {districts.length} districts across {groups.length} divisions. Select a
          district to see its heritage records.
        </p>
      ) : null}
      {body}
    </section>
  );
}
