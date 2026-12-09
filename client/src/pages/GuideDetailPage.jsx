import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, MapPin, ShieldCheck, User } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import PageMeta from '../components/common/PageMeta.jsx';
import { fetchGuideById } from '../services/guideService.js';
import {
  formatProductPrice,
  parsePositiveProductId,
} from '../services/productService.js';
import './GuideDetailPage.css';

export default function GuideDetailPage() {
  const { id } = useParams();
  const guideId = parsePositiveProductId(id);

  const [guide, setGuide] = useState(null);
  const [status, setStatus] = useState(guideId ? 'loading' : 'not-found');
  const [errorMessage, setErrorMessage] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setImgFailed(false);
  }, [guide?.avatar_url]);

  useEffect(() => {
    if (!guideId) {
      setStatus('not-found');
      setGuide(null);
      return;
    }

    const controller = new AbortController();
    async function load() {
      setStatus('loading');
      setErrorMessage('');
      try {
        const data = await fetchGuideById(guideId, {
          signal: controller.signal,
        });
        if (!data) {
          setStatus('not-found');
          setGuide(null);
          return;
        }
        setGuide(data);
        setStatus('success');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        if (err?.status === 404 || err?.status === 400) {
          setStatus('not-found');
          setGuide(null);
          return;
        }
        setErrorMessage(err?.message || 'Unable to load travel guide profile.');
        setStatus('error');
      }
    }

    load();
    return () => controller.abort();
  }, [guideId, reloadKey]);

  const locationParts = guide
    ? [guide.district_name, guide.division_name].filter(Boolean)
    : [];
  const rateText = guide ? formatProductPrice(guide.daily_rate) : null;

  return (
    <section className="hb-guide-detail" aria-label="Travel guide profile">
      {status === 'success' && guide && (
        <PageMeta
          title={`${guide.guide_name || 'Local Guide'} — Travel Guide`}
          description={guide.bio ? guide.bio.slice(0, 155) : undefined}
          ogType="profile"
        />
      )}
      {status === 'not-found' && (
        <PageMeta title="Guide Profile Not Found" noIndex />
      )}
      {status === 'error' && (
        <PageMeta title="Unable to Load Guide Profile" noIndex />
      )}
      <div className="hb-guide-detail__container">
        <Link to="/guides" className="hb-guide-detail__back">
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Back to Travel Guides</span>
        </Link>

        {status === 'loading' && (
          <div className="hb-guide-detail__state" role="status" aria-live="polite">
            Loading guide profile...
          </div>
        )}

        {status === 'not-found' && (
          <div className="hb-guide-detail__state">
            <h1 className="hb-title-2 hb-guide-detail__state-title">
              Guide Profile Not Found
            </h1>
            <p className="hb-guide-detail__state-text">
              This travel guide profile does not exist or is not currently listed
              as a verified active guide.
            </p>
            <Button variant="primary" to="/guides">
              Browse Travel Guides
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-guide-detail__state" role="alert">
            <h1 className="hb-title-2 hb-guide-detail__state-title">
              Unable to Load Profile
            </h1>
            <p className="hb-guide-detail__state-text">{errorMessage}</p>
            <Button
              type="button"
              variant="primary"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Try Again
            </Button>
          </div>
        )}

        {status === 'success' && guide && (
          <article className="hb-guide-detail__card">
            <header className="hb-guide-detail__hero">
              <div className="hb-guide-detail__avatar">
                {guide.avatar_url && !imgFailed ? (
                  <img
                    src={guide.avatar_url}
                    alt={guide.guide_name || 'Guide avatar'}
                    className="hb-guide-detail__avatar-img"
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <User size={40} strokeWidth={1.5} aria-hidden="true" />
                )}
              </div>

              <div>
                <p className="hb-eyebrow hb-guide-detail__eyebrow">
                  REGIONAL HERITAGE GUIDE
                </p>
                <h1 className="hb-title-2 hb-guide-detail__name">
                  {guide.guide_name || 'Local Guide'}
                </h1>
                <div className="hb-guide-detail__meta">
                  {locationParts.length > 0 && (
                    <span className="hb-guide-detail__location">
                      <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
                      <span>{locationParts.join(', ')}</span>
                    </span>
                  )}
                  {Boolean(guide.is_verified) && (
                    <span className="hb-guide-detail__badge">
                      <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
                      Verified Guide
                    </span>
                  )}
                </div>
              </div>
            </header>

            <div className="hb-guide-detail__stats">
              <div className="hb-guide-detail__stat">
                <span className="hb-mono hb-guide-detail__stat-label">
                  Daily Rate
                </span>
                <p className="hb-guide-detail__stat-value">
                  {rateText ? `${rateText} / day` : 'Not listed'}
                </p>
              </div>
              <div className="hb-guide-detail__stat">
                <span className="hb-mono hb-guide-detail__stat-label">
                  Experience
                </span>
                <p className="hb-guide-detail__stat-value">
                  {guide.experience_years ?? 0}{' '}
                  {Number(guide.experience_years) === 1 ? 'year' : 'years'}
                </p>
              </div>
              <div className="hb-guide-detail__stat">
                <span className="hb-mono hb-guide-detail__stat-label">
                  Languages
                </span>
                <p className="hb-guide-detail__stat-value">
                  {guide.languages || 'Not specified'}
                </p>
              </div>
            </div>

            <div className="hb-guide-detail__section">
              <h2 className="hb-title-3 hb-guide-detail__section-title">
                About &amp; Heritage Background
              </h2>
              <p className="hb-guide-detail__bio">
                {guide.bio || 'No biography provided.'}
              </p>
            </div>

            {Array.isArray(guide.expertise) && guide.expertise.length > 0 && (
              <div className="hb-guide-detail__section">
                <h2 className="hb-title-3 hb-guide-detail__section-title">
                  District &amp; Heritage Expertise
                </h2>
                <ul className="hb-guide-detail__expertise">
                  {guide.expertise.map((item) => (
                    <li
                      key={item.id || `${item.specialty}-${item.district_id || 'any'}`}
                      className="hb-guide-detail__expertise-item"
                    >
                      <strong>{item.specialty}</strong>
                      {item.district_name && (
                        <span className="hb-guide-detail__expertise-district">
                          {' '}
                          · {item.district_name}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="hb-guide-detail__actions">
              <Button variant="secondary" to="/destinations">
                Explore Regional Destinations
              </Button>
              <Button variant="secondary" to="/guides">
                Browse All Guides
              </Button>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
