import { CULTURAL_STORIES } from '../../data/homepageData.js';
import AsymmetricFolioCard from '../ui/AsymmetricFolioCard.jsx';
import KanthaDivider from '../ui/KanthaDivider.jsx';
import './CulturalStories.css';

/**
 * Dark-surface editorial band (#14332A Sundarbans Deep) highlighting
 * living Bangladeshi crafts in alternating 55/45 asymmetric folio modules.
 */
export default function CulturalStories() {
  const { eyebrow, title, lead, stories } = CULTURAL_STORIES;

  return (
    <section
      id="stories"
      className="hb-stories hb-surface-dark"
      aria-labelledby="stories-heading"
    >
      <div className="hb-stories__container">
        <header className="hb-stories__header">
          <p className="hb-mono hb-stories__eyebrow">{eyebrow}</p>
          <h2 id="stories-heading" className="hb-h1 hb-stories__title">
            {title}
          </h2>
          <p className="hb-lead hb-prose hb-stories__lead">{lead}</p>
        </header>

        <KanthaDivider variant="dark" />

        <div className="hb-stories__list">
          {stories.map((story, index) => (
            <div className="hb-stories__item" key={story.id}>
              <AsymmetricFolioCard story={story} />
              {index < stories.length - 1 && (
                <div className="hb-stories__divider">
                  <KanthaDivider variant="dark" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
