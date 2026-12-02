import { useId } from "react";
import "./DiscoverCulturalNote.css";

const DEFAULT_QUOTE =
  "Heritage is not only what we inherit from the past. It is what communities continue to practise, preserve and pass forward.";
const DEFAULT_BN_LABEL = "জীবন্ত ঐতিহ্য";
const DEFAULT_LABEL = "The living heritage";

const toText = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Editorial statement ("cultural note") for the Discover page.
 *
 * quote:   the statement text
 * bnLabel: small Bengali label above the statement (pass "" to hide)
 * label:   small English label above the statement (pass "" to hide)
 *
 * Add the `hb-surface-dark` class to the section from the outside for a dark
 * section; this component does not toggle it. Requires React 18+ (useId).
 */
export default function DiscoverCulturalNote({
  quote = DEFAULT_QUOTE,
  bnLabel = DEFAULT_BN_LABEL,
  label = DEFAULT_LABEL,
}) {
  const labelId = `hb-discover-cultural-note-label-${useId()}`;

  const quoteText = toText(quote);
  if (!quoteText) return null;

  const bnText = toText(bnLabel);
  const labelText = toText(label);
  const hasLabel = Boolean(bnText || labelText);

  return (
    <section
      className="hb-discover-cultural-note"
      aria-labelledby={hasLabel ? labelId : undefined}
    >
      <div className="hb-discover-cultural-note__inner">
        <div className="hb-discover-cultural-note__ornament" aria-hidden="true">
          <span className="hb-discover-cultural-note__diamond" />
        </div>

        {hasLabel && (
          <p className="hb-discover-cultural-note__label" id={labelId}>
            {bnText && (
              <span className="hb-discover-cultural-note__label-bn" lang="bn">
                {bnText}
              </span>
            )}
            {bnText && labelText ? " " : null}
            {labelText && (
              <span className="hb-discover-cultural-note__label-en">{labelText}</span>
            )}
          </p>
        )}

        <figure className="hb-discover-cultural-note__figure">
          <blockquote className="hb-discover-cultural-note__quote">
            <p>{quoteText}</p>
          </blockquote>
        </figure>
      </div>
    </section>
  );
}
