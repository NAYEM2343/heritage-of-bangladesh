import { SkeletonCardGrid } from "../ui/Skeleton.jsx";
import "./ExploreResultsState.css";

const STATES = {
  loading: {
    title: "Loading records",
    message: "Gathering heritage records. This should only take a moment.",
    role: "status",
  },
  error: {
    title: "Records couldn’t be loaded",
    message: "Something went wrong while loading the records. Check your connection and try again.",
    role: "alert",
  },
  empty: {
    title: "No records found",
    message: "Nothing matches your search yet. Try a different word, or clear a filter.",
    role: "status",
  },
};

function Icon({ status }) {
  if (status === "loading") {
    return <span className="hb-explore-results-state__spinner" />;
  }

  const common = {
    viewBox: "0 0 24 24",
    width: 28,
    height: 28,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    focusable: "false",
  };

  if (status === "error") {
    return (
      <svg {...common}>
        <path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" />
        <path d="M12 10v4.5M12 17.4v.1" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21M8 10.5h5" />
    </svg>
  );
}

/**
 * Loading, error, and empty states for the Explore results area.
 *
 * status:  "loading" | "error" | "empty"
 * message: optional custom message (replaces the default description)
 * onRetry: optional callback; shows a "Try again" button in the error state
 */
export default function ExploreResultsState({ status, message, onRetry }) {
  const state = STATES[status];
  if (!state) return null;

  if (status === "loading") {
    return <SkeletonCardGrid count={6} label={message || state.message} />;
  }

  const showRetry = status === "error" && typeof onRetry === "function";

  return (
    <div
      className={`hb-explore-results-state hb-explore-results-state--${status}`}
      role={state.role}
      aria-live={status === "error" ? "assertive" : "polite"}
    >
      <div className="hb-explore-results-state__icon" aria-hidden="true">
        <Icon status={status} />
      </div>

      <p className="hb-explore-results-state__title">{state.title}</p>
      <p className="hb-explore-results-state__message">
        {message || state.message}
      </p>

      {showRetry && (
        <button
          type="button"
          className="hb-explore-results-state__retry"
          onClick={onRetry}
        >
          Try again
        </button>
      )}
    </div>
  );
}
