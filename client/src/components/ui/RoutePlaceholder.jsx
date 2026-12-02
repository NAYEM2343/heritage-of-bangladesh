import { ArrowLeft } from 'lucide-react';
import Button from './Button.jsx';
import KanthaDivider from './KanthaDivider.jsx';
import './RoutePlaceholder.css';

/**
 * Minimal archival route shell for Phase 1B placeholder routes.
 * Preserves design tokens and editorial spacing without inventing data or page layouts.
 */
export default function RoutePlaceholder({
  eyebrow = 'ARCHIVE ROUTE · SHELL',
  title,
  banglaTitle,
  routePath,
  paramLabel,
  paramValue,
  description = 'This route is wired in the multi-page React Router foundation. Detailed page content and API integration will follow in upcoming phases.',
}) {
  return (
    <section className="hb-route-shell" aria-labelledby="route-shell-heading">
      <div className="hb-route-shell__container">
        <div className="hb-route-shell__card">
          <p className="hb-mono hb-route-shell__eyebrow">{eyebrow}</p>

          <h1 id="route-shell-heading" className="hb-h1 hb-route-shell__title">
            {title}
          </h1>

          {banglaTitle && (
            <p className="hb-route-shell__bn hb-bn-display" lang="bn">
              {banglaTitle}
            </p>
          )}

          <KanthaDivider variant="light" />

          <p className="hb-lead hb-prose hb-route-shell__description">
            {description}
          </p>

          <dl className="hb-route-shell__meta">
            <div className="hb-route-shell__meta-item">
              <dt className="hb-mono hb-route-shell__meta-label">Route Pattern</dt>
              <dd className="hb-mono hb-route-shell__meta-value">{routePath}</dd>
            </div>
            {paramValue && (
              <div className="hb-route-shell__meta-item">
                <dt className="hb-mono hb-route-shell__meta-label">
                  {paramLabel || 'Parameter'}
                </dt>
                <dd className="hb-mono hb-route-shell__meta-value">
                  {paramValue}
                </dd>
              </div>
            )}
          </dl>

          <div className="hb-route-shell__actions">
            <Button variant="primary" to="/">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Return to Home</span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
