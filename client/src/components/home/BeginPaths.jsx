import { Link } from 'react-router';
import './BeginPaths.css';

const ENTRY_PATHS = [
  {
    id: 'archive',
    label: 'Archive',
    description:
      'Search and filter published historical, architectural, and cultural entries by district and category.',
    actionLabel: 'Browse the archive',
    to: '/explore',
  },
  {
    id: 'destinations',
    label: 'Destinations',
    description:
      'Inspect all sixty-four districts on the interactive map to examine documented sites and heritage records.',
    actionLabel: 'Explore destinations',
    to: '/destinations',
  },
  {
    id: 'discover',
    label: 'Discover',
    description:
      'Read curated regional essays, timelines, and thematic pathways across the eight divisions.',
    actionLabel: 'Discover regions',
    to: '/discover',
  },
];

/**
 * Three restrained typographic navigation paths closing the homepage.
 */
export default function BeginPaths() {
  return (
    <section className="hb-begin-paths" aria-labelledby="begin-paths-heading">
      <div className="hb-begin-paths__container">
        <h2 id="begin-paths-heading" className="hb-eyebrow hb-begin-paths__eyebrow">
          Continue
        </h2>

        <div className="hb-begin-paths__grid">
          {ENTRY_PATHS.map((item) => (
            <div className="hb-begin-paths__item" key={item.id}>
              <h3 className="hb-h3 hb-begin-paths__title">{item.label}</h3>
              <p className="hb-begin-paths__desc">{item.description}</p>
              <Link className="hb-begin-paths__action hb-mono" to={item.to}>
                {item.actionLabel}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
