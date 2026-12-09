import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import HeritageDetailContent from '../components/heritage/HeritageDetailContent.jsx';
import RelatedDestinations from '../components/heritage/RelatedDestinations.jsx';
import Button from '../components/ui/Button.jsx';
import PageMeta from '../components/common/PageMeta.jsx';
import {
  fetchPublicHeritageRecordById,
  parsePositiveHeritageId,
} from '../services/heritageService.js';
import './HeritageDetailPage.css';

export default function HeritageDetailPage() {
  const { id } = useParams();
  const validId = parsePositiveHeritageId(id);

  const [record, setRecord] = useState(null);
  const [status, setStatus] = useState(validId ? 'loading' : 'not_found');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!validId) {
      setRecord(null);
      setStatus('not_found');
      return undefined;
    }

    const controller = new AbortController();
    setStatus('loading');

    fetchPublicHeritageRecordById(validId, { signal: controller.signal })
      .then((nextRecord) => {
        setRecord(nextRecord);
        setStatus('ready');
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setRecord(null);
        setStatus(
          error?.status === 404 || error?.status === 400 ? 'not_found' : 'error'
        );
      });

    return () => {
      controller.abort();
    };
  }, [validId, reloadCount]);

  const handleRetry = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  return (
    <section className="hb-heritage-detail" aria-label="Heritage record detail">
      {status === 'ready' && record && (
        <PageMeta
          title={record.title}
          description={record.summary || undefined}
          ogType="article"
        />
      )}
      {status === 'not_found' && (
        <PageMeta title="Heritage Record Not Found" noIndex />
      )}
      {status === 'error' && (
        <PageMeta title="Unable to Load Heritage Record" noIndex />
      )}
      <div className="hb-heritage-detail__container">
        <nav className="hb-heritage-detail__nav" aria-label="Breadcrumb">
          <Link className="hb-heritage-detail__back" to="/explore">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Explore</span>
          </Link>
        </nav>

        {status === 'loading' && (
          <div
            className="hb-heritage-detail__state"
            role="status"
            aria-live="polite"
          >
            <p className="hb-mono hb-heritage-detail__eyebrow">
              ARCHIVE RECORD · LOADING
            </p>
            <div className="hb-heritage-detail__loading-row">
              <span className="hb-heritage-detail__spinner" aria-hidden="true" />
              <p className="hb-lead hb-heritage-detail__loading-text">
                Loading heritage record…
              </p>
            </div>
          </div>
        )}

        {status === 'not_found' && (
          <div className="hb-heritage-detail__state" role="status">
            <p className="hb-mono hb-heritage-detail__eyebrow">
              ARCHIVE RECORD · NOT FOUND
            </p>
            <h1 className="hb-h1 hb-heritage-detail__state-title">
              Heritage record not found
            </h1>
            <p className="hb-lead hb-prose hb-heritage-detail__state-message">
              {validId
                ? 'No published heritage record was found for this ID.'
                : 'The requested heritage record ID is not valid.'}
            </p>
            <div className="hb-heritage-detail__actions">
              <Button variant="primary" to="/explore">
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Back to Explore</span>
              </Button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div
            className="hb-heritage-detail__state"
            role="alert"
            aria-live="assertive"
          >
            <p className="hb-mono hb-heritage-detail__eyebrow">
              ARCHIVE RECORD · UNAVAILABLE
            </p>
            <h1 className="hb-h1 hb-heritage-detail__state-title">
              Unable to load heritage record
            </h1>
            <p className="hb-lead hb-prose hb-heritage-detail__state-message">
              Something went wrong while loading this record. Check your
              connection and try again.
            </p>
            <div className="hb-heritage-detail__actions">
              <Button variant="primary" onClick={handleRetry}>
                Try again
              </Button>
              <Button variant="secondary" to="/explore">
                Back to Explore
              </Button>
            </div>
          </div>
        )}

        {status === 'ready' && record && (
          <>
            <HeritageDetailContent record={record} />
            <RelatedDestinations destinations={record.linked_destinations} />
          </>
        )}
      </div>
    </section>
  );
}
