import { HERO_DATA } from '../../data/homepageData.js';
import ArchivalMediaFrame from '../ui/ArchivalMediaFrame.jsx';
import Button from '../ui/Button.jsx';
import './HeroExhibition.css';

/**
 * Editorial exhibition hero section.
 * Mobile-first: photo frame leads on top (4/5 ratio).
 * Desktop (>= 1024px): asymmetric 5-col narrative / 7-col framed plate (16/11 ratio).
 */
export default function HeroExhibition() {
  return (
    <section className="hb-hero" aria-labelledby="hero-heading">
      <div className="hb-hero__container">
        <div className="hb-hero__grid">
          <div className="hb-hero__media">
            <ArchivalMediaFrame
              aspectRatio="hero"
              alt={HERO_DATA.featuredPlate.alt}
              plateCode={HERO_DATA.featuredPlate.plateCode}
              caption={HERO_DATA.featuredPlate.caption}
            />
          </div>

          <div className="hb-hero__content">
            <p className="hb-mono hb-hero__eyebrow">{HERO_DATA.eyebrow}</p>

            <h1 id="hero-heading" className="hb-display hb-hero__title">
              {HERO_DATA.title}
            </h1>

            <p className="hb-hero__bn hb-bn-display" lang="bn">
              {HERO_DATA.banglaSubtitle}
            </p>

            <p className="hb-lead hb-prose hb-hero__lead">{HERO_DATA.lead}</p>

            <div className="hb-hero__actions">
              <Button variant="primary" href={HERO_DATA.primaryCta.href}>
                {HERO_DATA.primaryCta.label}
              </Button>
              <Button variant="secondary" href={HERO_DATA.secondaryCta.href}>
                {HERO_DATA.secondaryCta.label}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
