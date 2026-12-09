import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { FOOTER_INFO, NAVIGATION_LINKS } from '../../data/homepageData.js';
import { fetchDestinationDivisions } from '../../services/heritageService.js';
import './SiteFooter.css';

/**
 * Editorial footer with 2px Sundarbans Deep top rule, 4-column layout (5/2/2/3),
 * React Router navigation links, API-driven division links, and colophon bar.
 */
export default function SiteFooter() {
  const [divisionsState, setDivisionsState] = useState({
    status: 'loading',
    items: [],
  });

  useEffect(() => {
    const controller = new AbortController();

    fetchDestinationDivisions({ signal: controller.signal })
      .then((items) => {
        if (controller.signal.aborted) return;
        setDivisionsState({
          status: 'ready',
          items: Array.isArray(items) ? items : [],
        });
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        setDivisionsState({ status: 'error', items: [] });
      });

    return () => controller.abort();
  }, []);

  const districtsTotal = useMemo(() => {
    if (divisionsState.status !== 'ready' || divisionsState.items.length === 0) {
      return null;
    }
    let sum = 0;
    for (const div of divisionsState.items) {
      if (typeof div.districtCount !== 'number') return null;
      sum += div.districtCount;
    }
    return sum;
  }, [divisionsState]);

  const divisionsHeading =
    divisionsState.status === 'ready' && divisionsState.items.length > 0
      ? `${divisionsState.items.length} Divisions`
      : 'Divisions';

  let divisionsContent;
  if (divisionsState.status === 'loading') {
    divisionsContent = (
      <p className="hb-site-footer__state" role="status">
        Loading divisions…
      </p>
    );
  } else if (divisionsState.status === 'error' || divisionsState.items.length === 0) {
    divisionsContent = (
      <div className="hb-site-footer__state">
        <p>Division directory is currently unavailable.</p>
        <Link to="/discover" className="hb-site-footer__link">
          Browse Discover
        </Link>
      </div>
    );
  } else {
    divisionsContent = (
      <ul className="hb-site-footer__list">
        {divisionsState.items.map((division) => (
          <li key={division.id}>
            <Link
              to={`/discover/${division.slug}`}
              className="hb-site-footer__link"
            >
              {division.name}
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  const coverageValue =
    divisionsState.status === 'ready' && divisionsState.items.length > 0
      ? districtsTotal !== null
        ? `${divisionsState.items.length} Divisions · ${districtsTotal} Districts`
        : `${divisionsState.items.length} Divisions`
      : divisionsState.status === 'loading'
        ? 'Loading coverage…'
        : 'Divisions & Districts';

  return (
    <footer id="footer" className="hb-site-footer">
      <div className="hb-site-footer__container">
        <div className="hb-site-footer__grid">
          <div className="hb-site-footer__brand-col">
            <Link to="/" className="hb-site-footer__brand-link">
              <p className="hb-site-footer__title">{FOOTER_INFO.brandTitle}</p>
              <p className="hb-site-footer__bn hb-bn-display" lang="bn">
                {FOOTER_INFO.brandSubtitle}
              </p>
            </Link>
            <p className="hb-site-footer__mission hb-prose">
              {FOOTER_INFO.mission}
            </p>
          </div>

          <div className="hb-site-footer__col">
            <h2 className="hb-eyebrow hb-site-footer__heading">Navigation</h2>
            <ul className="hb-site-footer__list">
              <li>
                <Link to="/" className="hb-site-footer__link">
                  Home
                </Link>
              </li>
              {NAVIGATION_LINKS.map((link) => (
                <li key={link.id}>
                  <Link to={link.to} className="hb-site-footer__link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="hb-site-footer__col">
            <h2 className="hb-eyebrow hb-site-footer__heading">
              {divisionsHeading}
            </h2>
            {divisionsContent}
          </div>

          <div className="hb-site-footer__col">
            <h2 className="hb-eyebrow hb-site-footer__heading">Archive Info</h2>
            <dl className="hb-site-footer__details">
              <div className="hb-site-footer__detail">
                <dt className="hb-mono hb-site-footer__detail-label">
                  Coverage
                </dt>
                <dd className="hb-site-footer__detail-value">
                  {coverageValue}
                </dd>
              </div>
              <div className="hb-site-footer__detail">
                <dt className="hb-mono hb-site-footer__detail-label">
                  Directory
                </dt>
                <dd className="hb-site-footer__detail-value">
                  Published heritage records &amp; destinations
                </dd>
              </div>
              <div className="hb-site-footer__detail">
                <dt className="hb-mono hb-site-footer__detail-label">
                  Repository
                </dt>
                <dd className="hb-site-footer__detail-value">
                  {FOOTER_INFO.repositoryLabel}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="hb-site-footer__colophon">
          <span className="hb-mono">{FOOTER_INFO.colophonLeft}</span>
          <span className="hb-mono">{FOOTER_INFO.colophonRight}</span>
        </div>
      </div>
    </footer>
  );
}
