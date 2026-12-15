import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import HomeStatusMessage from './HomeStatusMessage.jsx';
import Reveal from '../ui/Reveal.jsx';
import './HomeShared.css';
import './HomeCategoriesSection.css';

/**
 * Explore by Category.
 * Renders all 10 heritage categories with live published counts and links
 * to /explore?category=<slug>.
 */
export default function HomeCategoriesSection({ categoriesState, onRetry }) {
  const { status, items, error } = categoriesState;

  let body;
  if (status !== 'ready' || items.length === 0) {
    body = (
      <HomeStatusMessage
        status={status === 'ready' ? 'empty' : status}
        error={error}
        loadingMessage="Loading heritage categories…"
        emptyMessage="No heritage categories are currently defined."
        onRetry={onRetry}
      />
    );
  } else {
    body = (
      <ul className="hb-home-cats__grid">
        {items.map((cat) => {
          const target = `/explore?category=${encodeURIComponent(
            cat.slug || String(cat.id)
          )}`;
          return (
            <li key={cat.id} className="hb-home-cats__item">
              <Link to={target} className="hb-home-cats__card">
                <div className="hb-home-cats__head">
                  <span className="hb-home-cats__name">{cat.name}</span>
                  {typeof cat.publishedCount === 'number' ? (
                    <span className="hb-mono hb-home-cats__count">
                      {cat.publishedCount}{' '}
                      {cat.publishedCount === 1 ? 'record' : 'records'}
                    </span>
                  ) : null}
                </div>
                {cat.description ? (
                  <p className="hb-home-cats__desc">{cat.description}</p>
                ) : null}
                <span className="hb-home-cats__action">
                  <span>Browse {cat.name}</span>
                  <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section
      id="categories"
      className="hb-home-cats"
      aria-labelledby="home-categories-heading"
    >
      <div className="hb-home-container">
        <Reveal>
          <header className="hb-home-section-head">
            <div className="hb-home-section-head__copy">
              <p className="hb-eyebrow hb-home-section-head__eyebrow">
                Curated Taxonomy
              </p>
              <h2
                id="home-categories-heading"
                className="hb-h1 hb-home-section-head__title"
              >
                Explore by Category
              </h2>
              <p className="hb-home-section-head__lead">
                Navigate Bangladesh’s living heritage across ten thematic
                disciplines, from riverine geography and indigenous crops to
                folk music, cuisine, and architecture.
              </p>
            </div>

            <Link to="/explore" className="hb-home-link">
              <span>Browse Full Archive</span>
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </header>
        </Reveal>

        <Reveal delay={0.08}>{body}</Reveal>
      </div>
    </section>
  );
}
