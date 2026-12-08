import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import './HomeShared.css';
import './ExploreMoreSection.css';

const PLATFORM_SECTIONS = [
  {
    id: 'guides',
    eyebrow: 'Field Guidance',
    title: 'Guides',
    description:
      'Local guidance, regional context, and practical planning resources across Bangladesh.',
    cta: 'Open Guides',
    to: '/guides',
  },
  {
    id: 'marketplace',
    eyebrow: 'Artisan Directory',
    title: 'Marketplace',
    description:
      'Regional handloom textiles, ceramics, and handcrafted cultural goods from local workshops.',
    cta: 'Open Marketplace',
    to: '/marketplace',
  },
  {
    id: 'community',
    eyebrow: 'Travel Notes',
    title: 'Community',
    description:
      'Shared field observations, cultural stories, and reader reflections from across sixty-four districts.',
    cta: 'Open Community',
    to: '/community',
  },
];

/**
 * Explore More.
 * Concise horizontal navigation to Guides, Marketplace, and Community routes.
 */
export default function ExploreMoreSection() {
  return (
    <section
      className="hb-explore-more"
      aria-labelledby="explore-more-heading"
    >
      <div className="hb-home-container">
        <header className="hb-home-section-head">
          <div className="hb-home-section-head__copy">
            <p className="hb-eyebrow hb-home-section-head__eyebrow">
              Across the Website
            </p>
            <h2
              id="explore-more-heading"
              className="hb-h2 hb-home-section-head__title"
            >
              Explore More
            </h2>
          </div>
        </header>

        <div className="hb-explore-more__grid">
          {PLATFORM_SECTIONS.map((item) => (
            <div key={item.id} className="hb-explore-more__item">
              <p className="hb-eyebrow hb-explore-more__eyebrow">
                {item.eyebrow}
              </p>
              <h3 className="hb-h3 hb-explore-more__title">{item.title}</h3>
              <p className="hb-explore-more__desc">{item.description}</p>
              <Link to={item.to} className="hb-explore-more__link">
                <span>{item.cta}</span>
                <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
