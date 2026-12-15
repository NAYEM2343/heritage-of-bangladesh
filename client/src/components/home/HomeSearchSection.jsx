import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, Search } from 'lucide-react';
import Reveal from '../ui/Reveal.jsx';
import { formatPlaceLabel } from './homeFormatters.js';
import './HomeShared.css';
import './HomeSearchSection.css';

/**
 * Heritage Search.
 * Accessible live search across published heritage records with instant matches
 * and direct navigation to /explore?q=<query>.
 */
export default function HomeSearchSection({ heritage }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const trimmed = query.trim();
  const normalized = trimmed.toLowerCase();

  const matches = useMemo(() => {
    if (
      normalized.length < 2 ||
      heritage?.status !== 'ready' ||
      !Array.isArray(heritage.records)
    ) {
      return [];
    }
    return heritage.records
      .filter((r) => {
        const haystack = [
          r.title,
          r.summary,
          r.categoryName,
          r.districtName,
          r.divisionName,
          r.specialtyTag,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalized);
      })
      .slice(0, 6);
  }, [normalized, heritage?.status, heritage?.records]);

  const handleSubmit = (event) => {
    event.preventDefault();
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
  };

  return (
    <section
      id="search"
      className="hb-home-search"
      aria-labelledby="home-search-heading"
    >
      <div className="hb-home-container">
        <Reveal>
          <div className="hb-home-search__panel">
            <div className="hb-home-search__copy">
              <p className="hb-eyebrow hb-home-search__eyebrow">
                Archive Lookup
              </p>
              <h2
                id="home-search-heading"
                className="hb-h1 hb-home-search__title"
              >
                Search the Heritage Archive
              </h2>
              <p className="hb-lead hb-prose hb-home-search__lead">
                Find published heritage entries by monument, district, division,
                indigenous crop, fruit, flower, craft, or culinary tradition.
              </p>
            </div>

            <form
              className="hb-home-search__form"
              role="search"
              aria-label="Search published heritage records"
              onSubmit={handleSubmit}
            >
              <label htmlFor="home-archive-search" className="hb-sr-only">
                Search published heritage records
              </label>
              <div className="hb-home-search__input-wrap">
                <Search
                  size={18}
                  strokeWidth={1.75}
                  className="hb-home-search__icon"
                  aria-hidden="true"
                />
                <input
                  id="home-archive-search"
                  type="search"
                  className="hb-home-search__input"
                  placeholder="Try “Sundarbans”, “Rajshahi”, “Shapla”, “Shatkora”…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="hb-btn hb-btn--brand hb-home-search__btn"
              >
                Search Archive
              </button>
            </form>

            {normalized.length >= 2 ? (
              <div className="hb-home-search__results" aria-live="polite">
                {matches.length === 0 ? (
                  <p className="hb-home-search__empty">
                    No published records matched “{trimmed}”. Try another term or{' '}
                    <Link to="/explore" className="hb-home-link">
                      browse the full archive
                    </Link>
                    .
                  </p>
                ) : (
                  <>
                    <ul className="hb-home-search__list">
                      {matches.map((rec) => {
                        const place = formatPlaceLabel(
                          rec.districtName,
                          rec.divisionName
                        );
                        return (
                          <li key={rec.id} className="hb-home-search__item">
                            <Link
                              to={`/heritage/${rec.id}`}
                              className="hb-home-search__result-link"
                            >
                              <span className="hb-home-search__result-title">
                                {rec.title}
                              </span>
                              <span className="hb-mono hb-home-search__result-meta">
                                {[rec.categoryName, place]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="hb-home-search__more">
                      <Link
                        to={`/explore?q=${encodeURIComponent(trimmed)}`}
                        className="hb-home-link"
                      >
                        <span>View all results in Archive</span>
                        <ArrowRight
                          size={15}
                          strokeWidth={1.6}
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
