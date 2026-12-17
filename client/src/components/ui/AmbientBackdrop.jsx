import { useLocation } from 'react-router';
import HeroParticles from '../home/HeroParticles.jsx';
import './AmbientBackdrop.css';

/**
 * Global ambient atmosphere (drifting aurora orbs, fine grid lines, and rising gold particles)
 * rendered on non-home routes so every page shares the homepage's continuous ambient motion.
 * The homepage already renders its own hero-scoped atmosphere inside HeroSection.
 */
export default function AmbientBackdrop() {
  const { pathname } = useLocation();

  if (pathname === '/') {
    return null;
  }

  return (
    <div className="hb-ambient" aria-hidden="true">
      <div className="hb-ambient__orbs">
        <span className="hb-ambient__orb hb-ambient__orb--a" />
        <span className="hb-ambient__orb hb-ambient__orb--b" />
        <span className="hb-ambient__orb hb-ambient__orb--c" />
      </div>
      <div className="hb-ambient__grid-lines" />
      <HeroParticles />
    </div>
  );
}
