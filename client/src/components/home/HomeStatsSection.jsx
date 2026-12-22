import Reveal from '../ui/Reveal.jsx';
import ArchivalCountUp from '../motion/ArchivalCountUp.jsx';
import './HomeShared.css';
import './HomeStatsSection.css';

/**
 * National Heritage Statistics.
 * Displays live database totals without hardcoding counts.
 */
export default function HomeStatsSection({
  heritage,
  divisionsState,
  categoriesState,
}) {
  const isHeritageReady =
    heritage?.status === 'ready' && heritage?.isComplete && Array.isArray(heritage.records);

  const totalPublished = isHeritageReady ? heritage.records.length : null;

  const divisionsRepresented = isHeritageReady
    ? new Set(
        heritage.records
          .map((r) => r.divisionId)
          .filter((id) => id !== null && id !== undefined)
      ).size
    : divisionsState?.status === 'ready'
      ? divisionsState.items.length
      : null;

  const categoriesRepresented =
    categoriesState?.status === 'ready' && Array.isArray(categoriesState.items)
      ? categoriesState.items.filter(
          (c) => typeof c.publishedCount !== 'number' || c.publishedCount > 0
        ).length
      : isHeritageReady
        ? new Set(
            heritage.records
              .map((r) => r.categoryId)
              .filter((id) => id !== null && id !== undefined)
          ).size
        : null;

  const withPhotographs = isHeritageReady
    ? heritage.records.filter((r) => Boolean(r.primaryImageUrl)).length
    : null;

  const stats = [
    {
      id: 'published',
      value: totalPublished,
      label: 'Published Heritage Records',
      note: 'Verified entries in the live national archive',
    },
    {
      id: 'divisions',
      value: divisionsRepresented,
      label: 'Divisions Represented',
      note: 'Complete national coverage across Bangladesh',
    },
    {
      id: 'categories',
      value: categoriesRepresented,
      label: 'Categories Represented',
      note: 'Thematic domains from geography to living crafts',
    },
    {
      id: 'photographs',
      value: withPhotographs,
      label: 'Records with Photographs',
      note: 'Documented with verified archival & Commons imagery',
    },
  ];

  return (
    <section
      id="statistics"
      className="hb-home-stats hb-surface-dark"
      aria-labelledby="home-stats-heading"
    >
      <div className="hb-home-container">
        <Reveal>
          <header className="hb-home-stats__head">
            <p className="hb-eyebrow hb-home-stats__eyebrow">
              Live Archive Metrics
            </p>
            <h2
              id="home-stats-heading"
              className="hb-h1 hb-home-stats__title"
            >
              National Heritage Statistics
            </h2>
          </header>
        </Reveal>

        <Reveal delay={0.08}>
          <dl className="hb-home-stats__grid">
            {stats.map((stat) => (
              <div key={stat.id} className="hb-home-stats__card">
                <dd className="hb-home-stats__value">
                  {stat.value !== null ? <ArchivalCountUp value={stat.value} /> : '—'}
                </dd>
                <dt className="hb-home-stats__label">{stat.label}</dt>
                <p className="hb-home-stats__note">{stat.note}</p>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
