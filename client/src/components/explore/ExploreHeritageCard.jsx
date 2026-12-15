import { useState } from "react";
import { Link } from "react-router";
import MediaPlaceholder from "../common/MediaPlaceholder.jsx";
import { getResponsiveImageProps } from "../../utils/responsiveImage.js";
import "./ExploreHeritageCard.css";

/**
 * A single heritage record card for the Explore page.
 *
 * title:        required
 * description:  optional
 * image:        optional image URL
 * category:     optional category label
 * location:     optional location label
 * href:         optional link destination (no link is rendered without it)
 *
 * Optional extras: `imageAlt` (alt text; defaults to the title) and
 * `headingLevel` (2 to 6; defaults to 3) so the card fits your page outline.
 */
export default function ExploreHeritageCard({
  title,
  description,
  image,
  category,
  location,
  href,
  imageAlt,
  headingLevel = 3,
}) {
  const [imageFailed, setImageFailed] = useState(false);

  if (!title) return null;

  const level = Math.min(6, Math.max(2, Number(headingLevel) || 3));
  const Heading = `h${level}`;
  const showImage = Boolean(image) && !imageFailed;

  const classes = [
    "hb-explore-heritage-card",
    href ? "hb-explore-heritage-card--linked" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article className={classes}>
      <div className="hb-explore-heritage-card__media">
        {showImage ? (
          <img
            className="hb-explore-heritage-card__image"
            src={image}
            {...getResponsiveImageProps(image, "(max-width: 640px) 100vw, 480px")}
            alt={imageAlt || title}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <MediaPlaceholder variant="card" category={category} title={title} />
        )}
      </div>

      <div className="hb-explore-heritage-card__body">
        {category && (
          <p className="hb-explore-heritage-card__category">
            <span className="hb-explore-heritage-card__sr-only">Category: </span>
            {category}
          </p>
        )}

        <Heading className="hb-explore-heritage-card__title">
          {href ? (
            href.startsWith("/") ? (
              <Link className="hb-explore-heritage-card__link" to={href}>
                {title}
              </Link>
            ) : (
              <a className="hb-explore-heritage-card__link" href={href}>
                {title}
              </a>
            )
          ) : (
            title
          )}
        </Heading>

        {description && (
          <p className="hb-explore-heritage-card__description">{description}</p>
        )}

        {location && (
          <p className="hb-explore-heritage-card__location">
            <svg
              className="hb-explore-heritage-card__location-icon"
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
              <circle cx="12" cy="10" r="2.3" />
            </svg>
            <span>
              <span className="hb-explore-heritage-card__sr-only">Location: </span>
              {location}
            </span>
          </p>
        )}
      </div>
    </article>
  );
}
