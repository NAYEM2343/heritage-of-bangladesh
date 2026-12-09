/**
 * Shared accessible loading, empty, and error/retry UI for Division Detail sections.
 */
export default function DivisionSectionState({
  status,
  error,
  loadingMessage = 'Loading records…',
  emptyMessage = 'No records available.',
  onRetry,
  children,
}) {
  if (status === 'loading' || status === 'idle') {
    return (
      <p className="hb-division-state" role="status">
        {loadingMessage}
      </p>
    );
  }

  if (status === 'error') {
    return (
      <div className="hb-division-state" role="alert">
        <p>{error || 'Content could not be loaded.'}</p>
        {onRetry ? (
          <button
            type="button"
            className="hb-division-retry"
            onClick={onRetry}
          >
            Try again
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="hb-division-state">
      <p>{emptyMessage}</p>
      {children}
    </div>
  );
}
