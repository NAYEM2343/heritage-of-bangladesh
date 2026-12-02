import { Link } from 'react-router';
import { DIVISIONS_DATA, FOOTER_INFO, NAVIGATION_LINKS } from '../../data/homepageData.js';
import './SiteFooter.css';

/**
 * Editorial footer with 2px Sundarbans Deep top rule, 4-column layout (5/2/2/3),
 * React Router navigation links, division links, and colophon bar.
 */
export default function SiteFooter() {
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
            <h2 className="hb-eyebrow hb-site-footer__heading">8 Divisions</h2>
            <ul className="hb-site-footer__list">
              {DIVISIONS_DATA.map((division) => (
                <li key={division.id}>
                  <Link
                    to={`/discover/${division.id}`}
                    className="hb-site-footer__link"
                  >
                    {division.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="hb-site-footer__col">
            <h2 className="hb-eyebrow hb-site-footer__heading">Archive Info</h2>
            <dl className="hb-site-footer__details">
              {FOOTER_INFO.projectDetails.map((detail) => (
                <div className="hb-site-footer__detail" key={detail.label}>
                  <dt className="hb-mono hb-site-footer__detail-label">
                    {detail.label}
                  </dt>
                  <dd className="hb-site-footer__detail-value">
                    {detail.value}
                  </dd>
                </div>
              ))}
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
