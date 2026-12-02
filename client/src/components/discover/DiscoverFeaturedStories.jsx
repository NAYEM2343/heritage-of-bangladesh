import { useId, useState } from "react";
import "./DiscoverFeaturedStories.css";

// Default stories are plain, unlinked content. No images are bundled, so each
// card shows its graceful fallback plate until an `image` URL is supplied.
const DEFAULT_STORIES = [
  {
    id: "jamdani",
    category: "Textile arts",
    title: "The Art of Jamdani",
    description:
      "Explore the heritage of traditional Jamdani weaving and the artisans who preserve it.",
    bn: "জামদানি",
  },
  {
    id: "baul",
    category: "Music and philosophy",
    title: "The Living Baul Tradition",
    description:
      "Discover the music, philosophy and cultural significance of Bangladesh’s Baul community.",
    bn: "বাউল",
  },
  {
    id: "lalbagh",
    category: "Architecture",
    title: "The Legacy of Lalbagh Fort",
    description:
      "Explore the history and architectural heritage of this historic Mughal-era landmark.",
    bn: "লালবাগ",
  },
];

function StoryCard({ story, TitleTag }) {
  const [failedSrc, setFailedSrc] = useState(null);

  const image = typeof story.image === "string" ? story.image.trim() : "";
  const showImage = Boolean(image) && failedSrc !== image;
  const alt = typeof story.imageAlt === "string" ? story.imageAlt : story.title;

  return (
    <article className="hb-discover-featured-stories__card">
      <div className="hb-discover-featured-stories__media">
        {showImage ? (
          <img
            className="hb-discover-featured-stories__image"
            src={image}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailedSrc(image)}
          />
        ) : (
          <div
            className="hb-discover-featured-stories__placeholder"
            aria-hidden="true"
          >
            {story.bn && (
              <span
                className="hb-discover-featured-stories__placeholder-word"
                lang="bn"
              >
                {story.bn}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="hb-discover-featured-stories__body">
        {story.category && (
          <p className="hb-discover-featured-stories__category">
            {story.category}
          </p>
        )}

        <TitleTag className="hb-discover-featured-stories__title">
          {story.title}
        </TitleTag>

        {story.description && (
          <p className="hb-discover-featured-stories__description">
            {story.description}
          </p>
        )}

        <svg
          className="hb-discover-featured-stories__indicator"
          viewBox="0 0 40 12"
          width="40"
          height="12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M1 6h37M33 1.5 38 6l-5 4.5" />
        </svg>
      </div>
    </article>
  );
}

/**
 * Editorial section of featured heritage stories for the Discover page.
 *
 * stories:      array of { id?, title, category?, description?, image?,
 *               imageAlt?, bn? } (items without a title are skipped).
 *               `image` is a URL; without it, a fallback plate shows the
 *               optional Bengali word `bn`. Cards are intentionally unlinked.
 * heading:      section heading (default "Featured stories")
 * headingLevel: 2 to 5 (default 2); story titles use the next level down
 *
 * Requires React 18+ (uses useId).
 */
export default function DiscoverFeaturedStories({
  stories = DEFAULT_STORIES,
  heading = "Featured stories",
  headingLevel = 2,
}) {
  const headingId = `hb-discover-featured-stories-heading-${useId()}`;

  const items = Array.isArray(stories)
    ? stories.filter(
        (story) => story && typeof story.title === "string" && story.title.trim()
      )
    : [];
  if (items.length === 0) return null;

  const level = Math.min(5, Math.max(2, Number(headingLevel) || 2));
  const Heading = `h${level}`;
  const TitleTag = `h${level + 1}`;

  // Exactly three stories get the asymmetric editorial layout.
  const listClass =
    "hb-discover-featured-stories__list" +
    (items.length === 3 ? " hb-discover-featured-stories__list--editorial" : "");

  return (
    <section className="hb-discover-featured-stories" aria-labelledby={headingId}>
      <div className="hb-discover-featured-stories__inner">
        <header className="hb-discover-featured-stories__header">
          <Heading id={headingId} className="hb-discover-featured-stories__heading">
            {heading}
          </Heading>
        </header>

        <ul className={listClass} role="list">
          {items.map((story, index) => (
            <li
              className="hb-discover-featured-stories__item"
              key={story.id ?? `${story.title}-${index}`}
            >
              <StoryCard story={story} TitleTag={TitleTag} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
