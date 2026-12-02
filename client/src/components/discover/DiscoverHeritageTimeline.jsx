import { useId } from "react";
import "./DiscoverHeritageTimeline.css";

// Default periods are broad, neutral orientation points. They carry no dates
// on purpose: the boundaries between periods overlap and vary by region and
// by historian. Supply an optional `span` per period if you want to show one.
const DEFAULT_PERIODS = [
  {
    id: "ancient",
    title: "Ancient Bengal",
    description:
      "The earliest settlements, kingdoms and monastic centres of the region, remembered today through archaeological sites and early religious traditions.",
  },
  {
    id: "early-medieval",
    title: "Early Medieval Bengal",
    description:
      "A time of regional dynasties and learning, in which Buddhist and Hindu traditions shaped art, architecture and scholarship.",
  },
  {
    id: "sultanate",
    title: "Sultanate Bengal",
    description:
      "An era of regional rule when new mosques, towns and literary traditions took shape, many of them still visible today.",
  },
  {
    id: "mughal",
    title: "Mughal Bengal",
    description:
      "A period of imperial administration and trade that left forts, mosques, gardens and textile traditions across the delta.",
  },
  {
    id: "colonial",
    title: "Colonial Bengal",
    description:
      "A time of British rule that reshaped cities, trade, education and landscape, and that communities experienced in many different ways.",
  },
  {
    id: "modern",
    title: "Modern Bangladesh",
    description:
      "The era of the contemporary nation, in which long-standing heritage is documented, practised and reimagined.",
  },
];

const DEFAULT_INTRODUCTION =
  "A brief orientation to the long history in which Bangladesh’s heritage was made, from the earliest settlements to the present day.";

const DEFAULT_NOTE =
  "These periods are broad groupings offered for orientation only. Their boundaries overlap, vary by region and are interpreted differently by historians. This is not a complete chronology.";

const toText = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Introductory heritage timeline for the Discover page.
 *
 * periods:      array of { id?, title, description?, span? } (items without a
 *               title are skipped). `span` is optional display text, such as
 *               an approximate range; none is shown by default.
 * heading:      section heading (default "Heritage through time")
 * introduction: short paragraph under the heading (pass "" to hide)
 * note:         orientation note under the timeline (pass "" to hide)
 * headingLevel: 2 to 5 (default 2); period titles use the next level down
 *
 * Add the `hb-surface-dark` class to the section from the outside for a dark
 * section; this component does not toggle it. Requires React 18+ (useId).
 */
export default function DiscoverHeritageTimeline({
  periods = DEFAULT_PERIODS,
  heading = "Heritage through time",
  introduction = DEFAULT_INTRODUCTION,
  note = DEFAULT_NOTE,
  headingLevel = 2,
}) {
  const headingId = `hb-discover-heritage-timeline-heading-${useId()}`;

  const items = Array.isArray(periods)
    ? periods.filter((period) => period && toText(period.title))
    : [];
  if (items.length === 0) return null;

  const level = Math.min(5, Math.max(2, Number(headingLevel) || 2));
  const Heading = `h${level}`;
  const TitleTag = `h${level + 1}`;

  const introText = toText(introduction);
  const noteText = toText(note);

  return (
    <section className="hb-discover-heritage-timeline" aria-labelledby={headingId}>
      <div className="hb-discover-heritage-timeline__inner">
        <header className="hb-discover-heritage-timeline__header">
          <Heading id={headingId} className="hb-discover-heritage-timeline__heading">
            {heading}
          </Heading>
          {introText && (
            <p className="hb-discover-heritage-timeline__introduction">
              {introText}
            </p>
          )}
        </header>

        <ol className="hb-discover-heritage-timeline__track" role="list">
          {items.map((period, index) => {
            const span = toText(period.span);
            const description = toText(period.description);

            return (
              <li
                className="hb-discover-heritage-timeline__item"
                key={period.id ?? `${period.title}-${index}`}
              >
                <span className="hb-discover-heritage-timeline__marker" aria-hidden="true" />

                <p className="hb-discover-heritage-timeline__index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </p>

                {span && <p className="hb-discover-heritage-timeline__span">{span}</p>}

                <TitleTag className="hb-discover-heritage-timeline__title">
                  {toText(period.title)}
                </TitleTag>

                {description && (
                  <p className="hb-discover-heritage-timeline__description">
                    {description}
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        {noteText && <p className="hb-discover-heritage-timeline__note">{noteText}</p>}
      </div>
    </section>
  );
}
