import { useId, useState } from "react";
import "./DiscoverHeritageCategories.css";

// Default content. No images or routes are bundled: entries stay unlinked and
// typographic until `image` and/or `href` are supplied through the `categories` prop.
const DEFAULT_CATEGORIES = [
  {
    id: "architecture",
    bn: "স্থাপত্য ও ঐতিহাসিক স্থান",
    title: "Architecture & Historic Places",
    description:
      "Mosques, forts, temples, monasteries and historic towns that carry the built memory of the land.",
  },
  {
    id: "crafts",
    bn: "ঐতিহ্যবাহী কারুশিল্প",
    title: "Traditional Crafts",
    description:
      "Weaving, pottery, metalwork and other handmade practices passed from one generation of artisans to the next.",
  },
  {
    id: "music",
    bn: "সংগীত ও পরিবেশনা শিল্প",
    title: "Music & Performing Arts",
    description:
      "Folk songs, devotional traditions, dance and theatre that continue to be performed and shared.",
  },
  {
    id: "food",
    bn: "খাদ্য ও রন্ধনশৈলী",
    title: "Food & Culinary Heritage",
    description:
      "Everyday recipes, regional flavours and festive dishes that tell stories of place and community.",
  },
  {
    id: "festivals",
    bn: "উৎসব ও অনুষ্ঠান",
    title: "Festivals & Celebrations",
    description:
      "Seasonal, religious and community gatherings that bring people together through shared rituals.",
  },
  {
    id: "living",
    bn: "জীবন্ত ঐতিহ্য",
    title: "Living Traditions",
    description:
      "Customs, skills and beliefs that communities practise today and pass forward.",
  },
];

const toText = (value) => (typeof value === "string" ? value.trim() : "");

function CategoryEntry({ category, TitleTag }) {
  const [failedSrc, setFailedSrc] = useState(null);

  const title = toText(category.title);
  const bn = toText(category.bn);
  const description = toText(category.description);
  const image = toText(category.image);
  const href = toText(category.href);
  const linked = href !== "";

  // A missing or broken image simply leaves the entry typographic.
  const showImage = image !== "" && failedSrc !== image;
  const alt = typeof category.imageAlt === "string" ? category.imageAlt : title;

  return (
    <article
      className={`hb-discover-heritage-categories__entry${
        linked ? " hb-discover-heritage-categories__entry--linked" : ""
      }`}
    >
      {showImage && (
        <div className="hb-discover-heritage-categories__media">
          <img
            className="hb-discover-heritage-categories__image"
            src={image}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailedSrc(image)}
          />
        </div>
      )}

      <span className="hb-discover-heritage-categories__marker" aria-hidden="true" />

      {bn && (
        <p className="hb-discover-heritage-categories__bn" lang="bn">
          {bn}
        </p>
      )}

      <TitleTag className="hb-discover-heritage-categories__title">
        {linked ? (
          <a className="hb-discover-heritage-categories__link" href={href}>
            {title}
          </a>
        ) : (
          title
        )}
      </TitleTag>

      {description && (
        <p className="hb-discover-heritage-categories__description">
          {description}
        </p>
      )}
    </article>
  );
}

/**
 * Editorial collection of heritage categories for the Discover page.
 *
 * categories:   array of { id?, title, bn?, description?, image?, imageAlt?, href? }
 *               (items without a title are skipped; a link is rendered only
 *               when `href` is a non-empty string)
 * heading:      section heading (default "Categories of heritage")
 * headingLevel: 2 to 5 (default 2); category titles use the next level down
 *
 * Add the `hb-surface-dark` class to the section from the outside for a dark
 * section; this component does not toggle it. Requires React 18+ (useId).
 */
export default function DiscoverHeritageCategories({
  categories = DEFAULT_CATEGORIES,
  heading = "Categories of heritage",
  headingLevel = 2,
}) {
  const headingId = `hb-discover-heritage-categories-heading-${useId()}`;

  const items = Array.isArray(categories)
    ? categories.filter((category) => category && toText(category.title))
    : [];
  if (items.length === 0) return null;

  const level = Math.min(5, Math.max(2, Number(headingLevel) || 2));
  const Heading = `h${level}`;
  const TitleTag = `h${level + 1}`;

  return (
    <section className="hb-discover-heritage-categories" aria-labelledby={headingId}>
      <div className="hb-discover-heritage-categories__inner">
        <header className="hb-discover-heritage-categories__header">
          <Heading id={headingId} className="hb-discover-heritage-categories__heading">
            {heading}
          </Heading>
        </header>

        <ul className="hb-discover-heritage-categories__list" role="list">
          {items.map((category, index) => (
            <li
              className="hb-discover-heritage-categories__item"
              key={category.id ?? `${category.title}-${index}`}
            >
              <CategoryEntry category={category} TitleTag={TitleTag} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
