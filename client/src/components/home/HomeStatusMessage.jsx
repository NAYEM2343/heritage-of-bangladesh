/**
 * Shared accessible loading, empty, and error state with retry action
 * for live API homepage sections.
 */
export default function HomeStatusMessage({
  status,
  error,
  emptyMessage,
  loadingMessage = 'Loading records…',
  onRetry,
}) {
  if (status === 'loading') {
    return (
      <p className="hb-home-state" role="status">
        {loadingMessage}
      </p>
    );
  }

  if (status === 'error') {
    return (
      <div className="hb-home-state" role="alert">
        <p>{error || 'Content is currently unavailable.'}</p>
        {onRetry ? (
          <button type="button" className="hb-home-retry" onClick={onRetry}>
            Try again
          </button>
        ) : null}
      </div>
    );
  }

  return <p className="hb-home-state">{emptyMessage}</p>;
}
