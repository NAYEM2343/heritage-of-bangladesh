import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import DestinationDetailContent from '../components/tourism/DestinationDetailContent.jsx';
import Button from '../components/ui/Button.jsx';
import PageMeta from '../components/common/PageMeta.jsx';
import {
  fetchDestinationBySlug,
  parseDestinationSlug,
} from '../services/tourismService.js';
import './DestinationDetailPage.css';

export default function DestinationDetailPage() {
  const { slug } = useParams();
  const validSlug = parseDestinationSlug(slug);

  const [destination, setDestination] = useState(null);
  const [status, setStatus] = useState(validSlug ? 'loading' : 'not_found');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!validSlug) {
      setDestination(null);
      setStatus('not_found');
      return undefined;
    }

    const controller = new AbortController();
    setStatus('loading');

    fetchDestinationBySlug(validSlug, { signal: controller.signal })
      .then((nextDestination) => {
        if (controller.signal.aborted) return;
        setDestination(nextDestination);
        setStatus('ready');
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        setDestination(null);
        setStatus(
          error?.status === 404 || error?.status === 400 ? 'not_found' : 'error'
        );
      });

    return () => {
      controller.abort();
    };
  }, [validSlug, reloadCount]);

  const handleRetry = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  return (
    <section
      className="hb-destination-detail"
      aria-label="Destination detail"
    >
      {status === 'ready' && destination && (
        <PageMeta
          title={destination.name}
          description={
            destination.description
              ? destination.description.slice(0, 155)
              : undefined
          }
          ogType="article"
        />
      )}
      {status === 'not_found' && (
        <PageMeta title="Destination Not Found" noIndex />
      )}
      {status === 'error' && (
        <PageMeta title="Unable to Load Destination" noIndex />
      )}
      <div className="hb-destination-detail__container">
        <nav className="hb-destination-detail__nav" aria-label="Breadcrumb">
          <Link className="hb-destination-detail__back" to="/destinations">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Destinations</span>
          </Link>
        </nav>

        {status === 'loading' && (
          <div
            className="hb-destination-detail__state"
            role="status"
            aria-live="polite"
          >
            <p className="hb-mono hb-destination-detail__eyebrow">
              DESTINATION ENTRY · LOADING
            </p>
            <div className="hb-destination-detail__loading-row">
              <span
                className="hb-destination-detail__spinner"
                aria-hidden="true"
              />
              <p className="hb-lead hb-destination-detail__loading-text">
                Loading destination record…
              </p>
            </div>
          </div>
        )}

        {status === 'not_found' && (
          <div className="hb-destination-detail__state" role="status">
            <p className="hb-mono hb-destination-detail__eyebrow">
              DESTINATION ENTRY · NOT FOUND
            </p>
            <h1 className="hb-h1 hb-destination-detail__state-title">
              Destination not found
            </h1>
            <p className="hb-lead hb-prose hb-destination-detail__state-message">
              {validSlug
                ? 'No published tourism destination matches this address.'
                : 'The requested destination identifier is not valid.'}
            </p>
            <div className="hb-destination-detail__actions">
              <Button variant="primary" to="/destinations">
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Back to Destinations</span>
              </Button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div
            className="hb-destination-detail__state"
            role="alert"
            aria-live="assertive"
          >
            <p className="hb-mono hb-destination-detail__eyebrow">
              DESTINATION ENTRY · UNAVAILABLE
            </p>
            <h1 className="hb-h1 hb-destination-detail__state-title">
              Unable to load destination
            </h1>
            <p className="hb-lead hb-prose hb-destination-detail__state-message">
              Something went wrong while loading this destination. Check your
              connection and try again.
            </p>
            <div className="hb-destination-detail__actions">
              <Button variant="primary" onClick={handleRetry}>
                Try again
              </Button>
              <Button variant="secondary" to="/destinations">
                Back to Destinations
              </Button>
            </div>
          </div>
        )}

        {status === 'ready' && destination && (
          <DestinationDetailContent destination={destination} />
        )}
      </div>
    </section>
  );
}
