import { useId } from "react";
import "./DestinationsIntro.css";

const DEFAULT_LABEL = "গন্তব্য";
const DEFAULT_TITLE = "Heritage destinations across Bangladesh";
const DEFAULT_DESCRIPTION =
  "Travel through the places where Bangladesh’s heritage can still be seen and felt, from historic cities and ancient monasteries to river landscapes and living villages. Each destination invites you to look closely and visit with care.";

const toText = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Destinations page introduction for Heritage of Bangladesh.
 * Self-contained: no props required, no routes, images or data.
 *
 * label:       short Bengali eyebrow (pass "" to hide)
 * title:       page heading (rendered as the page's h1)
 * description: short introductory paragraph (pass "" to hide)
 *
 * Add the `hb-surface-dark` class to the header from the outside for a dark
 * section; this component does not toggle it. Requires React 18+ (useId).
 */
export default function DestinationsIntro({
  label = DEFAULT_LABEL,
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
}) {
  const titleId = `hb-destinations-intro-title-${useId()}`;

  const labelText = toText(label);
  const titleText = toText(title);
  const descriptionText = toText(description);

  if (!titleText) return null;

  return (
    <header className="hb-destinations-intro" aria-labelledby={titleId}>
      <div className="hb-destinations-intro__inner">
        <div className="hb-destinations-intro__mark" aria-hidden="true">
          <span className="hb-destinations-intro__diamond" />
        </div>

        <div className="hb-destinations-intro__text">
          {labelText && (
            <p className="hb-destinations-intro__label" lang="bn">
              {labelText}
            </p>
          )}

          <h1 id={titleId} className="hb-destinations-intro__title">
            {titleText}
          </h1>

          {descriptionText && (
            <p className="hb-destinations-intro__description">{descriptionText}</p>
          )}
        </div>
      </div>
    </header>
  );
}
