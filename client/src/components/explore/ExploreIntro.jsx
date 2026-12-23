import "./ExploreIntro.css";

/**
 * Explore page introduction for Heritage of Bangladesh.
 * Self-contained: no props required, no external dependencies.
 */
export default function ExploreIntro({
  title = "Explore Bangladesh’s living heritage",
  description = "Discover the places, crafts, and traditions that tell the story of Bangladesh. Browse the archive and follow the heritage that interests you.",
  label = null,
}) {
  return (
    <header className="hb-explore-intro" aria-labelledby="hb-explore-intro-title">
      <div className="hb-explore-intro__inner">
        <div className="hb-explore-intro__text">
          {label ? (
            <p className="hb-explore-intro__label">
              <span className="hb-explore-intro__label-bn" lang="bn">
                {label.bn}
              </span>
              <span className="hb-explore-intro__label-gloss">{label.gloss}</span>
            </p>
          ) : null}
          <h1 id="hb-explore-intro-title" className="hb-explore-intro__title">
            {title}
          </h1>
          <p className="hb-explore-intro__description">{description}</p>
        </div>

        <div className="hb-explore-intro__arch" aria-hidden="true" />
      </div>
    </header>
  );
}
