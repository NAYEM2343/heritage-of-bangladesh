import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import Reveal from '../ui/Reveal.jsx';
import './HomeShared.css';
import './HomeEditorialSection.css';

/**
 * Editorial Introduction.
 * Explains the purpose of the Heritage of Bangladesh national archive and
 * its cultural, geographic, and ecological significance.
 */
export default function HomeEditorialSection() {
  return (
    <section
      id="editorial"
      className="hb-home-editorial"
      aria-labelledby="home-editorial-heading"
    >
      <div className="hb-home-container">
        <Reveal>
          <div className="hb-home-editorial__grid">
            <div className="hb-home-editorial__lead-col">
              <p className="hb-eyebrow hb-home-editorial__eyebrow">
                About the Archive
              </p>
              <h2
                id="home-editorial-heading"
                className="hb-h1 hb-home-editorial__title"
              >
                A Living Monograph for Sixty-Four Districts
              </h2>
            </div>

            <div className="hb-home-editorial__body-col">
              <p className="hb-lead hb-prose hb-home-editorial__prose">
                Heritage of Bangladesh preserves documented knowledge of the
                country’s monuments, river systems, wetlands, agricultural
                traditions, indigenous fruits and flowers, folk music, crafts,
                and regional cuisines in one structured public repository.
              </p>
              <p className="hb-prose hb-home-editorial__prose">
                Every published entry connects physical geography with lived
                community heritage—linking archaeological sites, ecological
                landscapes, and artisan traditions to their exact districts and
                verified historical sources.
              </p>
              <div className="hb-home-editorial__links">
                <Link to="/explore" className="hb-home-link">
                  <span>Browse the Archive</span>
                  <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                </Link>
                <Link to="/destinations" className="hb-home-link">
                  <span>Open District Map</span>
                  <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
