import DestinationsIntro from './DestinationsIntro';
import './DestinationsHero.css';

/**
 * Wrapper that composes the existing, unmodified DestinationsIntro.
 * Uses <section> to avoid nesting <header> inside DestinationsIntro's <header>.
 * Later phases can place the interactive map inside this wrapper.
 */
export default function DestinationsHero() {
  return (
    <section className="dest-hero" aria-label="Destinations introduction">
      <DestinationsIntro />
    </section>
  );
}
