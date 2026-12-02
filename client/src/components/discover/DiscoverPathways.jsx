import { useId } from "react";
import "./DiscoverPathways.css";

// Default pathways are plain content: none of them has an href, so nothing
// navigates until you pass confirmed routes through the `pathways` prop.
const DEFAULT_PATHWAYS = [
  {
    id: "place",
    bn: "স্থান",
    title: "Explore by place",
    description:
      "Begin with a district and look at the heritage that has grown around it.",
  },
  {
    id: "tradition",
    bn: "ঐতিহ্য",
    title: "Explore by tradition",
    description:
      "Follow the crafts, music, and festivals handed down through generations.",
  },
  {
    id: "story",
    bn: "গল্প",
    title: "Explore by story",
    description:
      "Read the history behind a single site, object, or custom.",
  },
];

/**
 * Discovery pathways for the Discover page.
 *
 * pathways:     array of { id?, title, description?, bn?, href? }
 *               (items without a title are skipped; a link is rendered only
 *               when `href` is provided)
 * heading:      section heading (default "Choose a way in")
 * headingLevel: 2 to 5 (default 2); pathway titles use the next level down
 *
 * Requires React 18+ (uses useId).
 */
export default function DiscoverPathways({
  pathways = DEFAULT_PATHWAYS,
  heading = "Choose a way in",
  headingLevel = 2,
}) {
  const headingId = `hb-discover-pathways-heading-${useId()}`;

  const items = Array.isArray(pathways)
    ? pathways.filter((item) => item && typeof item.title === "string" && item.title.trim())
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
            const linked = typeof item.href === "string" && item.href.trim() !== "";

            return (
              <li className="hb-discover-pathways__item" key={item.id ?? `${item.title}-${index}`}>
                <article
                  className={`hb-discover-pathways__card${
                    linked ? " hb-discover-pathways__card--linked" : ""
                  }`}
                >
                  {item.bn && (
                    <p className="hb-discover-pathways__glyph" lang="bn">
                      {item.bn}
                    </p>
                  )}

                  <ItemHeading className="hb-discover-pathways__title">
                    {linked ? (
                      <a className="hb-discover-pathways__link" href={item.href}>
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
