import './DiscoverSectionState.css';

/**
 * Shared accessible loading, empty, and error state with retry action for
 * API-driven Discover sections.
 */
export default function DiscoverSectionState({
  status,
  error,
  loadingMessage = 'Loading records…',
  emptyMessage = 'No records are currently available.',
  onRetry,
}) {
  if (status === 'loading') {
    return (
      <p className="hb-discover-state" role="status">
        {loadingMessage}
      </p>
    );
  }

  if (status === 'error') {
    return (
      <div className="hb-discover-state" role="alert">
        <p>{error || 'Content is currently unavailable.'}</p>
        {onRetry ? (
          <button type="button" className="hb-discover-state__retry" onClick={onRetry}>
            Try again
          </button>
        ) : null}
      </div>
    );
  }

  return <p className="hb-discover-state">{emptyMessage}</p>;
}
