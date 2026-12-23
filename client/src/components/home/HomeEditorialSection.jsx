import { useRef } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { m, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { EditorialReveal, ScrollHairlineRule } from './HomeScrollChoreography.jsx';
import './HomeShared.css';
import './HomeEditorialSection.css';

export default function HomeEditorialSection() {
  const sectionRef = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const leadY = useTransform(scrollYProgress, [0, 1], [-16, 16]);
  const bodyY = useTransform(scrollYProgress, [0, 1], [16, -16]);

  return (
    <section
      id="editorial"
      ref={sectionRef}
      className="hb-home-editorial"
      aria-labelledby="home-editorial-heading"
    >
      <div className="hb-home-container">
        <ScrollHairlineRule />
        <EditorialReveal>
          <div className="hb-home-editorial__grid">
            <m.div
              className="hb-home-editorial__lead-col"
              style={reduced ? undefined : { y: leadY }}
            >
              <p className="hb-eyebrow hb-home-editorial__eyebrow">
                About the Archive
              </p>
              <h2
                id="home-editorial-heading"
                className="hb-h1 hb-home-editorial__title"
              >
                A Living Monograph for Sixty-Four Districts
              </h2>
            </m.div>

            <m.div
              className="hb-home-editorial__body-col"
              style={reduced ? undefined : { y: bodyY }}
            >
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
            </m.div>
          </div>
        </EditorialReveal>
      </div>
    </section>
  );
}
