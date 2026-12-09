import DivisionSectionState from './DivisionSectionState.jsx';
import './DivisionShared.css';
import './DivisionDistrictsSection.css';

/**
 * Displays all districts belonging to the resolved division along with each
 * district's live published heritage_count from GET /api/districts?division_id=...
 */
export default function DivisionDistrictsSection({
  divisionName,
  districtsState,
  onRetry,
}) {
  const { status, items, total, error } = districtsState;
  const displayCount =
    status === 'ready'
      ? typeof total === 'number'
        ? total
        : items.length
      : null;

  return (
    <section
      className="hb-division-districts"
      aria-labelledby="division-districts-heading"
    >
      <div className="hb-division-container">
        <header className="hb-division-sec-head">
          <div className="hb-division-sec-head__copy">
            <p className="hb-eyebrow hb-division-sec-head__eyebrow">
              Constituent Districts
            </p>
            <h2
              id="division-districts-heading"
              className="hb-h2 hb-division-sec-head__title"
            >
              Districts of {divisionName}
              {displayCount !== null ? ` (${displayCount})` : ''}
            </h2>
          </div>
        </header>

        {status !== 'ready' || items.length === 0 ? (
          <DivisionSectionState
            status={status}
            error={error}
            loadingMessage={`Loading districts in ${divisionName}…`}
            emptyMessage={`No districts are currently listed for ${divisionName}.`}
            onRetry={onRetry}
          />
        ) : (
          <ul className="hb-division-districts__grid">
            {items.map((district) => {
              const count =
                typeof district.heritageCount === 'number'
                  ? district.heritageCount
                  : 0;
              return (
                <li key={district.id} className="hb-division-districts__item">
                  <div className="hb-division-districts__row">
                    <div className="hb-division-districts__header">
                      <span className="hb-division-districts__name">
                        {district.name}
                      </span>
                      <span className="hb-mono hb-division-districts__count">
                        {count} {count === 1 ? 'heritage record' : 'heritage records'}
                      </span>
                    </div>
                    {district.overview ? (
                      <p className="hb-division-districts__overview">
                        {district.overview}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
