import { useMemo } from 'react';
import { Link } from 'react-router';
import './RegionsIndex.css';

/**
 * Eight clean typographic division entries linking to /discover/:divisionSlug.
 * Displays per-division heritage counts only when the complete heritage catalog
 * has loaded without pagination truncation.
 */
export default function RegionsIndex({ divisionsState, heritage, onRetry }) {
  const { status, items, error } = divisionsState;

  const countsByDivision = useMemo(() => {
    if (heritage?.status !== 'ready' || !heritage?.isComplete) return null;
    const map = new Map();
    for (const record of heritage.records) {
      if (record?.divisionId !== null && record?.divisionId !== undefined) {
        map.set(record.divisionId, (map.get(record.divisionId) || 0) + 1);
      }
    }
    return map;
  }, [heritage?.status, heritage?.isComplete, heritage?.records]);

  let body;
  if (status === 'loading') {
    body = (
      <p className="hb-regions-index__state" role="status">
        Loading regions…
      </p>
    );
  } else if (status === 'error') {
    body = (
      <div className="hb-regions-index__state" role="alert">
        <p>{error || 'Regional directory is currently unavailable.'}</p>
        <button type="button" className="hb-regions-index__retry" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  } else if (items.length === 0) {
    body = (
      <p className="hb-regions-index__state">
        No divisions are currently listed.
      </p>
    );
  } else {
    body = (
      <ul className="hb-regions-index__grid">
        {items.map((division) => {
          const count = countsByDivision ? countsByDivision.get(division.id) ?? 0 : null;
          return (
            <li className="hb-regions-index__item" key={division.id}>
              <Link
                className="hb-regions-index__link"
                to={`/discover/${division.slug}`}
              >
                <span className="hb-regions-index__name">{division.name}</span>
                {count !== null ? (
                  <span className="hb-mono hb-regions-index__count">
                    {count} {count === 1 ? 'record' : 'records'}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section className="hb-regions-index" aria-labelledby="regions-index-heading">
      <div className="hb-regions-index__container">
        <header className="hb-regions-index__header">
          <h2 id="regions-index-heading" className="hb-h2 hb-regions-index__title">
            Regions
          </h2>
        </header>
        {body}
      </div>
    </section>
  );
}
