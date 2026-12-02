import { useId } from "react";
import "./DiscoverIntro.css";

/**
 * Discover page introduction for Heritage of Bangladesh.
 * Self-contained: no props required, no external dependencies.
 *
 * title:       page heading
 * description: short supporting text
 * label:       { bn, gloss } small supporting label (or string)
 *
 * Requires React 18+ (uses useId).
 */
export default function DiscoverIntro({
  title = "Discover the stories behind Bangladesh’s heritage",
  description = "Wander through places, crafts, and traditions you might not have come looking for. From ancient monasteries to village weaving traditions, each one opens onto a longer story.",
  label = { bn: "আবিষ্কার", gloss: "Bengali for “discover”" },
}) {
  const titleId = `hb-discover-intro-title-${useId()}`;

  const bnText =
    typeof label === "string"
      ? label.trim()
      : label && typeof label === "object" && typeof label.bn === "string"
        ? label.bn.trim()
        : "";
  const glossText =
    label && typeof label === "object" && typeof label.gloss === "string"
      ? label.gloss.trim()
      : "";
  const hasLabel = Boolean(bnText || glossText);

  return (
    <header
      className="hb-discover-intro"
      aria-labelledby={title ? titleId : undefined}
    >
      <div className="hb-discover-intro__inner">
        <div className="hb-discover-intro__ripple" aria-hidden="true" />

        <div className="hb-discover-intro__text">
          {hasLabel && (
            <p className="hb-discover-intro__label">
              {bnText && (
                <span className="hb-discover-intro__label-bn" lang="bn">
                  {bnText}
                </span>
              )}
              {glossText && (
                <span className="hb-discover-intro__label-gloss">
                  {glossText}
                </span>
              )}
            </p>
          )}

          {title && (
            <h1 id={titleId} className="hb-discover-intro__title">
              {title}
            </h1>
          )}

          {description && (
            <p className="hb-discover-intro__description">{description}</p>
          )}
        </div>
      </div>
    </header>
  );
}
