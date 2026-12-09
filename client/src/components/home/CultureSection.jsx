import { useMemo } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import HomeStatusMessage from './HomeStatusMessage.jsx';
import { formatPlaceLabel } from './homeFormatters.js';
import './HomeShared.css';
import './CultureSection.css';

const CULTURAL_CATEGORY_SLUGS = new Set([
  'arts-and-crafts',
  'folk-music',
  'traditional-food',
  'culture',
]);

/**
 * Culture and Heritage.
 * Highlights real cultural heritage entries (crafts, folk music, culinary heritage)
 * alongside the live taxonomy from GET /api/heritage/categories, without inventing stories.
 */
export default function CultureSection({
  categoriesState,
  heritage,
  onRetryCategories,
  onRetryHeritage,
}) {
  const { status: catStatus, items: categories, error: catError } =
    categoriesState;

  const featuredTraditions = useMemo(() => {
    if (heritage?.status !== 'ready' || !Array.isArray(heritage.records)) {
      return [];
    }
    const matching = heritage.records.filter((record) =>
      CULTURAL_CATEGORY_SLUGS.has(record.categorySlug)
    );
    return (matching.length > 0 ? matching : heritage.records).slice(0, 3);
  }, [heritage?.status, heritage?.records]);

  let traditionsBody;
  if (heritage?.status === 'loading') {
    traditionsBody = (
      <HomeStatusMessage
        status="loading"
        loadingMessage="Loading cultural records…"
      />
    );
  } else if (heritage?.status === 'error') {
    traditionsBody = (
      <HomeStatusMessage
        status="error"
        error={heritage.error}
        onRetry={onRetryHeritage}
      />
    );
  } else if (featuredTraditions.length === 0) {
    traditionsBody = (
      <HomeStatusMessage
        status="empty"
        emptyMessage="No cultural heritage entries are currently published."
      />
    );
  } else {
    traditionsBody = (
      <ul className="hb-culture-sec__traditions">
        {featuredTraditions.map((record) => {
          const place = formatPlaceLabel(record.districtName, record.divisionName);
          const meta = [record.categoryName, place, record.specialtyTag]
            .filter(Boolean)
            .join(' · ');

          return (
            <li key={record.id} className="hb-culture-sec__tradition-item">
              {meta ? (
                <p className="hb-mono hb-culture-sec__tradition-meta">{meta}</p>
              ) : null}
              <h4 className="hb-h3 hb-culture-sec__tradition-title">
                <Link
                  to={`/heritage/${record.id}`}
                  className="hb-culture-sec__tradition-link"
                >
                  {record.title}
                </Link>
              </h4>
              {record.summary ? (
                <p className="hb-culture-sec__tradition-summary">
                  {record.summary}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    );
  }

  let categoriesBody;
  if (catStatus !== 'ready' || categories.length === 0) {
    categoriesBody = (
      <HomeStatusMessage
        status={catStatus === 'ready' ? 'empty' : catStatus}
        error={catError}
        loadingMessage="Loading heritage categories…"
        emptyMessage="No heritage categories are currently defined."
        onRetry={onRetryCategories}
      />
    );
  } else {
    categoriesBody = (
      <ul className="hb-culture-sec__cats">
        {categories.map((cat) => {
          const categoryTarget = `/explore?category=${encodeURIComponent(
            cat.slug || String(cat.id)
          )}`;
          return (
            <li key={cat.id} className="hb-culture-sec__cat-item">
              <Link to={categoryTarget} className="hb-culture-sec__cat-link">
                <div className="hb-culture-sec__cat-head">
                  <span className="hb-culture-sec__cat-name">{cat.name}</span>
                  {typeof cat.publishedCount === 'number' ? (
                    <span className="hb-mono hb-culture-sec__cat-count">
                      {cat.publishedCount}{' '}
                      {cat.publishedCount === 1 ? 'record' : 'records'}
                    </span>
                  ) : null}
                </div>
                {cat.description ? (
                  <p className="hb-culture-sec__cat-desc">{cat.description}</p>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section
      className="hb-culture-sec"
      aria-labelledby="culture-section-heading"
    >
      <div className="hb-home-container">
        <header className="hb-home-section-head">
          <div className="hb-home-section-head__copy">
            <p className="hb-eyebrow hb-home-section-head__eyebrow">
              Living Traditions &amp; Domains
            </p>
            <h2
              id="culture-section-heading"
              className="hb-h1 hb-home-section-head__title"
            >
              Culture and Heritage
            </h2>
            <p className="hb-home-section-head__lead">
              Artisanal crafts, regional music, foodways, and historical
              categories preserved within the live archive.
            </p>
          </div>

          <Link to="/explore" className="hb-home-link">
            <span>Browse all categories</span>
            <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </header>

        <div className="hb-culture-sec__columns">
          <div className="hb-culture-sec__col">
            <h3 className="hb-eyebrow hb-culture-sec__col-label">
              Living Crafts, Music &amp; Traditions
            </h3>
            {traditionsBody}
          </div>

          <div className="hb-culture-sec__col">
            <h3 className="hb-eyebrow hb-culture-sec__col-label">
              Heritage Taxonomy
            </h3>
            {categoriesBody}
          </div>
        </div>
      </div>
    </section>
  );
}
