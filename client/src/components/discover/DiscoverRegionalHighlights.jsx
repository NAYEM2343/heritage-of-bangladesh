import { useId, useState } from "react";
import "./DiscoverRegionalHighlights.css";

// Default content. No image URLs or routes are bundled: each division shows a
// fallback plate until `image` is supplied through the `divisions` prop.
// Descriptions are deliberately general and carry no statistics or dates.
const DEFAULT_DIVISIONS = [
  {
    id: "dhaka",
    name: "Dhaka",
    bn: "ঢাকা",
    description:
      "The capital region, a centre of urban life where historic quarters, markets and long-standing crafts continue side by side.",
  },
  {
    id: "chattogram",
    name: "Chattogram",
    bn: "চট্টগ্রাম",
    description:
      "A division of hills and coastline on the Bay of Bengal, shaped by sea trade, port life and its hill communities.",
  },
  {
    id: "rajshahi",
    name: "Rajshahi",
    bn: "রাজশাহী",
    description:
      "A north-western region of broad river plains, known for its silk and for archaeological sites of early Bengal.",
  },
  {
    id: "khulna",
    name: "Khulna",
    bn: "খুলনা",
    description:
      "A south-western division of rivers and tidal forest, including part of the Sundarbans and the historic mosque city of Bagerhat.",
  },
  {
    id: "barishal",
    name: "Barishal",
    bn: "বরিশাল",
    description:
      "A southern delta region of rivers, canals and waterways, where daily life is closely tied to the water.",
  },
  {
    id: "sylhet",
    name: "Sylhet",
    bn: "সিলেট",
    description:
      "A north-eastern region of hills, tea gardens and haor wetlands, with traditions of its own.",
  },
];

const toText = (value) => (typeof value === "string" ? value.trim() : "");

function DivisionEntry({ division, NameTag }) {
  const [failedSrc, setFailedSrc] = useState(null);

  const name = toText(division.name);
  const bn = toText(division.bn);
  const description = toText(division.description);
  const image = toText(division.image);

  const showImage = image !== "" && failedSrc !== image;
  const alt = typeof division.imageAlt === "string" ? division.imageAlt : name;

  return (
    <article className="hb-discover-regional-highlights__entry">
      <div className="hb-discover-regional-highlights__media">
        {showImage ? (
          <img
            className="hb-discover-regional-highlights__image"
            src={image}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailedSrc(image)}
          />
        ) : (
          <div
            className="hb-discover-regional-highlights__plate"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="hb-discover-regional-highlights__body">
        <NameTag className="hb-discover-regional-highlights__name">{name}</NameTag>

        {bn && (
          <p className="hb-discover-regional-highlights__bn">
            <span
              className="hb-discover-regional-highlights__marker"
              aria-hidden="true"
            />
            <span lang="bn">{bn}</span>
          </p>
        )}

        {description && (
          <p className="hb-discover-regional-highlights__description">
            {description}
          </p>
        )}
      </div>
    </article>
  );
}

/**
 * Editorial overview of regional divisions for the Discover page.
 *
 * divisions:    array of { id?, name, bn?, description?, image?, imageAlt? }
 *               (items without a name are skipped). `image` is a URL; without
 *               one, or if it fails to load, a fallback plate is shown.
 * heading:      section heading (default "Heritage across the regions")
 * headingLevel: 2 to 5 (default 2); division names use the next level down
 *
 * Add the `hb-surface-dark` class to the section from the outside for a dark
 * section; this component does not toggle it. Requires React 18+ (useId).
 */
export default function DiscoverRegionalHighlights({
  divisions = DEFAULT_DIVISIONS,
  heading = "Heritage across the regions",
  headingLevel = 2,
}) {
  const headingId = `hb-discover-regional-highlights-heading-${useId()}`;

  const items = Array.isArray(divisions)
    ? divisions.filter((division) => division && toText(division.name))
    : [];
  if (items.length === 0) return null;

  const level = Math.min(5, Math.max(2, Number(headingLevel) || 2));
  const Heading = `h${level}`;
  const NameTag = `h${level + 1}`;

  return (
    <section className="hb-discover-regional-highlights" aria-labelledby={headingId}>
      <div className="hb-discover-regional-highlights__inner">
        <header className="hb-discover-regional-highlights__header">
          <Heading id={headingId} className="hb-discover-regional-highlights__heading">
            {heading}
          </Heading>
        </header>

        <ul className="hb-discover-regional-highlights__list" role="list">
          {items.map((division, index) => (
            <li
              className="hb-discover-regional-highlights__item"
              key={division.id ?? `${division.name}-${index}`}
            >
              <DivisionEntry division={division} NameTag={NameTag} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
