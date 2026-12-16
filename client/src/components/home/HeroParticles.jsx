import { useMemo } from 'react';
import './HeroParticles.css';

/**
 * Drifting golden motes (React Bits "Particles" idea) done with ~24 CSS-animated
 * spans instead of a canvas/WebGL library. Positions are deterministic so
 * renders are stable. Hidden under prefers-reduced-motion.
 */
export default function HeroParticles({ count = 24 }) {
  const motes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (i * 47 + 13) % 100; // pseudo-random but stable
        const b = (i * 29 + 7) % 100;
        return {
          left: `${a}%`,
          size: 2 + (b % 4),
          duration: 14 + (b % 12),
          delay: -((a * 0.37) % 14),
          drift: ((b % 9) - 4) * 8,
        };
      }),
    [count]
  );

  return (
    <div className="hb-particles" aria-hidden="true">
      {motes.map((p, i) => (
        <span
          key={i}
          className="hb-particles__mote"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            '--hb-drift': `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
