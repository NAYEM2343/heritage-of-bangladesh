import { useId } from 'react';
import { Link } from 'react-router';
import './DiscoverPathways.css';

const DEFAULT_PATHWAYS = [
  {
    id: 'place',
    bn: 'স্থান',
    title: 'Explore by place',
    description:
      'Open the sixty-four district atlas to examine local geography, destinations, and regional heritage.',
    href: '/destinations',
  },
  {
    id: 'tradition',
    bn: 'ঐতিহ্য',
    title: 'Explore by tradition',
    description:
      'Filter published records across architecture, crafts, folk music, foodways, and landmarks.',
    href: '/explore',
  },
  {
    id: 'region',
    bn: 'অঞ্চল',
    title: 'Explore by region',
    description:
      'Browse Bangladesh across its eight administrative divisions and constituent districts.',
    href: '#discover-regions',
  },
];

/**
 * Discovery pathways for the Discover page.
 */
export default function DiscoverPathways({
  pathways = DEFAULT_PATHWAYS,
  heading = 'Choose a way in',
  headingLevel = 2,
}) {
  const headingId = `hb-discover-pathways-heading-${useId()}`;

  const items = Array.isArray(pathways)
    ? pathways.filter(
        (item) => item && typeof item.title === 'string' && item.title.trim()
      )
    : [];
  if (items.length === 0) return null;

  const level = Math.min(5, Math.max(2, Number(headingLevel) || 2));
  const Heading = `h${level}`;
  const ItemHeading = `h${level + 1}`;

  return (
    <section className="hb-discover-pathways" aria-labelledby={headingId}>
      <div className="hb-discover-pathways__inner">
        <Heading id={headingId} className="hb-discover-pathways__heading">
          {heading}
        </Heading>

        <ul className="hb-discover-pathways__list" role="list">
          {items.map((item, index) => {
            const href = typeof item.href === 'string' ? item.href.trim() : '';
            const linked = href !== '';
            const isInternalRoute = linked && href.startsWith('/');

            return (
              <li
                className="hb-discover-pathways__item"
                key={item.id ?? `${item.title}-${index}`}
              >
                <article
                  className={`hb-discover-pathways__card${
                    linked ? ' hb-discover-pathways__card--linked' : ''
                  }`}
                >
                  {item.bn && (
                    <p className="hb-discover-pathways__glyph" lang="bn">
                      {item.bn}
                    </p>
                  )}

                  <ItemHeading className="hb-discover-pathways__title">
                    {isInternalRoute ? (
                      <Link className="hb-discover-pathways__link" to={href}>
                        {item.title}
                      </Link>
                    ) : linked ? (
                      <a className="hb-discover-pathways__link" href={href}>
                        {item.title}
                      </a>
                    ) : (
                      item.title
                    )}
                  </ItemHeading>

                  {item.description && (
                    <p className="hb-discover-pathways__description">
                      {item.description}
                    </p>
                  )}

                  {linked && (
                    <svg
                      className="hb-discover-pathways__chevron"
                      viewBox="0 0 24 24"
                      width="20"
                      height="20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
