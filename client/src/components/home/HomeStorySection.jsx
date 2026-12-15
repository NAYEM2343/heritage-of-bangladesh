import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import './HomeShared.css';
import './HomeStorySection.css';

const CHAPTERS = [
  {
    id: 'rivers',
    label: 'Rivers & Delta',
    title: 'A land made by water',
    body:
      'The Padma, Jamuna and Meghna carry silt across the delta, shaping fields, markets and settlements. Much of the country’s cultural life follows its rivers.',
  },
  {
    id: 'monuments',
    label: 'Monuments',
    title: 'Stone, terracotta and memory',
    body:
      'From ancient monasteries to Mughal-era mosques and zamindar houses, the archive documents built heritage and where each site stands.',
  },
  {
    id: 'crafts',
    label: 'Living Crafts',
    title: 'Made by hand, region by region',
    body:
      'Weaving, pottery, cane and metalwork are passed down within families and districts, giving each region its own recognisable hand.',
  },
  {
    id: 'nature',
    label: 'Nature & Flavour',
    title: 'Forests, fruit and the kitchen',
    body:
      'Mangrove forests, seasonal fruits and regional dishes sit beside the monuments as part of the same inheritance.',
  },
];

/**
 * Scroll-driven storytelling: a sticky chapter numeral (left) follows whichever
 * chapter (right) is nearest the middle of the viewport. Plain stack on mobile,
 * and no motion under prefers-reduced-motion.
 */
export default function HomeStorySection() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const refs = useRef([]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(Number(entry.target.dataset.index));
        });
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const current = CHAPTERS[active];

  return (
    <section className="hb-story" aria-labelledby="home-story-heading">
      <div className="hb-story__glow" aria-hidden="true" />
      <div className="hb-home-container hb-story__layout">
        <div className="hb-story__sticky" aria-hidden="true">
          <p className="hb-eyebrow hb-story__kicker">The Archive, in four chapters</p>
          <div className="hb-story__numeral-wrap">
            <AnimatePresence mode="wait" initial={false}>
              <m.span
                key={current.id}
                className="hb-story__numeral"
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -24 }}
                transition={{ duration: reduce ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                0{active + 1}
              </m.span>
            </AnimatePresence>
          </div>
          <p className="hb-mono hb-story__label">{current.label}</p>
          <div className="hb-story__dots">
            {CHAPTERS.map((c, i) => (
              <span key={c.id} className={`hb-story__dot${i === active ? ' is-active' : ''}`} />
            ))}
          </div>
        </div>

        <div className="hb-story__chapters">
          <h2 id="home-story-heading" className="hb-sr-only">
            The archive in four chapters
          </h2>
          {CHAPTERS.map((c, i) => (
            <article
              key={c.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-index={i}
              className={`hb-story__chapter${i === active ? ' is-active' : ''}`}
            >
              <p className="hb-mono hb-story__chapter-no">0{i + 1} · {c.label}</p>
              <h3 className="hb-h2 hb-story__chapter-title">{c.title}</h3>
              <p className="hb-lead hb-story__chapter-body">{c.body}</p>
            </article>
          ))}
          <Link to="/explore" className="hb-home-link hb-story__cta">
            <span>Browse the full archive</span>
            <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
