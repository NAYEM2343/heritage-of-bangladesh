import { useEffect, useId, useRef, useState } from "react";
import "./ExploreSearchBar.css";

/**
 * Explore page search bar for Heritage of Bangladesh.
 * Self-contained: calls `onSearch(text)` on submit and does nothing else.
 */
export default function ExploreSearchBar({
  onSearch,
  value: controlledValue,
  placeholder = "Search sites, crafts, and traditions",
  label = "Search heritage records",
  inputId,
}) {
  const generatedId = useId();
  const resolvedInputId = inputId || generatedId;
  const [value, setValue] = useState(controlledValue ?? "");
  const inputRef = useRef(null);

  useEffect(() => {
    if (controlledValue !== undefined) {
      setValue(controlledValue);
    }
  }, [controlledValue]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (typeof onSearch === "function") {
      onSearch(value.trim());
    }
  };

  const handleClear = () => {
    setValue("");
    if (typeof onSearch === "function") {
      onSearch("");
    }
    inputRef.current?.focus();
  };

  const handleInputChange = (event) => {
    const nextValue = event.target.value;
    setValue(nextValue);
    if (nextValue === "" && typeof onSearch === "function") {
      onSearch("");
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape" && value) {
      event.preventDefault();
      handleClear();
    }
  };

  return (
    <form
      className="hb-explore-search"
      role="search"
      aria-label="Heritage records"
      onSubmit={handleSubmit}
    >
      <label className="hb-explore-search__label" htmlFor={resolvedInputId}>
        {label}
      </label>

      <div className="hb-explore-search__field">
        <svg
          className="hb-explore-search__icon"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5 21 21" />
        </svg>

        <input
          ref={inputRef}
          id={resolvedInputId}
          className="hb-explore-search__input"
          type="search"
          name="q"
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
        />

        {value && (
          <button
            type="button"
            className="hb-explore-search__clear"
            aria-label="Clear search"
            onClick={handleClear}
          >
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        )}

        <button type="submit" className="hb-explore-search__submit">
          <span className="hb-explore-search__submit-text">Search</span>
          <svg
            className="hb-explore-search__submit-icon"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5 21 21" />
          </svg>
        </button>
      </div>
    </form>
  );
}
