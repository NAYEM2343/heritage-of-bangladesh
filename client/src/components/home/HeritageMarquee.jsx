import './HeritageMarquee.css';

const ROW_ONE = [
  'Sundarbans', 'Paharpur', 'Sixty Dome Mosque', 'Jamdani', 'Hilsa',
  "Cox's Bazar", 'Ahsan Manzil', 'Nakshi Kantha', 'Lalbagh Fort', 'Sylhet Tea',
];
const ROW_TWO = [
  'Mahasthangarh', 'Kuakata', 'Rangamati', 'Terracotta', 'Padma',
  'Sonargaon', 'Muslin', 'Bhawal', 'Sreemangal', 'Rajshahi Silk',
];

function Row({ items, reverse = false }) {
  // Two identical halves so translateX(-50%) loops seamlessly.
  const half = (hidden) => (
    <ul className="hb-marquee__half" aria-hidden={hidden || undefined}>
      {items.map((label) => (
        <li key={label} className="hb-marquee__item">
          <span className="hb-marquee__label">{label}</span>
          <span className="hb-marquee__dot" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`hb-marquee__row${reverse ? ' hb-marquee__row--reverse' : ''}`}>
      <div className="hb-marquee__track">
        {half(false)}
        {half(true)}
      </div>
    </div>
  );
}

/** Continuous two-row ticker of heritage names (React Bits "Marquee / Scroll Velocity" idea, CSS-only). */
export default function HeritageMarquee() {
  return (
    <section className="hb-marquee" aria-label="Places and traditions documented in the archive">
      <Row items={ROW_ONE} />
      <Row items={ROW_TWO} reverse />
    </section>
  );
}
