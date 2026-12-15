import { useMemo } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import HomeStatusMessage from './HomeStatusMessage.jsx';
import Reveal from '../ui/Reveal.jsx';
import './HomeShared.css';
import './RegionsSection.css';

function formatDivisionMeta(division, heritageCount) {
  const parts = [];
  if (typeof division.districtCount === 'number') {
    parts.push(
      `${division.districtCount} ${
        division.districtCount === 1 ? 'district' : 'districts'
      }`
    );
  }
  if (heritageCount !== null) {
    parts.push(
      `${heritageCount} ${
        heritageCount === 1 ? 'heritage record' : 'heritage records'
      }`
    );
  }
  return parts.join(' · ');
}

/**
 * Discover the Regions.
 * Lists all eight divisions with routes to /discover/:divisionSlug, live district
 * counts from /api/divisions, and heritage counts only when the catalog is complete.
 */
export default function RegionsSection({ divisionsState, heritage, onRetry }) {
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
  if (status !== 'ready' || items.length === 0) {
    body = (
      <HomeStatusMessage
        status={status === 'ready' ? 'empty' : status}
        error={error}
        loadingMessage="Loading administrative divisions…"
        emptyMessage="No divisions are currently listed."
        onRetry={onRetry}
      />
    );
  } else {
    body = (
      <ul className="hb-regions-sec__grid">
        {items.map((division) => {
          const heritageCount = countsByDivision
            ? countsByDivision.get(division.id) ?? 0
            : null;
          const meta = formatDivisionMeta(division, heritageCount);

          return (
            <li key={division.id} className="hb-regions-sec__item">
              <Link
                to={`/discover/${division.slug}`}
                className="hb-regions-sec__link"
              >
                <span className="hb-regions-sec__label">
                  <span className="hb-regions-sec__name">{division.name}</span>
                  {meta ? (
                    <span className="hb-mono hb-regions-sec__meta">{meta}</span>
                  ) : null}
                </span>
                <ArrowRight
                  size={15}
                  strokeWidth={1.6}
                  className="hb-regions-sec__arrow"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section
      className="hb-regions-sec"
      aria-labelledby="regions-section-heading"
    >
      <div className="hb-home-container">
        <Reveal>
          <header className="hb-home-section-head">
            <div className="hb-home-section-head__copy">
              <p className="hb-eyebrow hb-home-section-head__eyebrow">
                Regional Geography
              </p>
              <h2
                id="regions-section-heading"
                className="hb-h1 hb-home-section-head__title"
              >
                Discover the Regions
              </h2>
              <p className="hb-home-section-head__lead">
                Browse Bangladesh across its eight administrative divisions and
                their constituent districts.
              </p>
            </div>

            <Link to="/discover" className="hb-home-link">
              <span>Discover all regions</span>
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </header>
        </Reveal>

        <Reveal delay={0.08}>{body}</Reveal>
      </div>
    </section>
  );
}
