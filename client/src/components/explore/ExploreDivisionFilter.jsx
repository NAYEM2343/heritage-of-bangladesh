import { useState } from "react";
import "./ExploreDivisionFilter.css";

/**
 * Single-choice division filter for the Explore page.
 *
 * divisions: array of strings, or objects shaped { value, label }.
 * value:     selected division value (optional; makes the component controlled).
 * onChange:  called with the selected division value (optional).
 * allValue:  the value used for the "All divisions" option (default "all").
 *
 * Built on a native <select>, so keyboard support (Tab, arrow keys, type-ahead,
 * Home/End) and screen reader announcements come from the browser.
 */
export default function ExploreDivisionFilter({
  divisions = [],
  value,
  onChange,
  allValue = "all",
  allLabel = "All divisions",
  label = "Division",
  id = "hb-explore-division-filter",
}) {
  const [internalValue, setInternalValue] = useState(allValue);
  const isControlled = value !== undefined;
  const selected = isControlled ? value : internalValue;

  const options = [
    { value: allValue, label: allLabel },
    ...divisions.map((division) =>
      typeof division === "object" && division !== null
        ? { value: division.value, label: division.label ?? String(division.value) }
        : { value: division, label: String(division) }
    ),
  ];

  const handleChange = (event) => {
    // <select> values are always strings, so map back to the original value.
    const match = options.find(
      (option) => String(option.value) === event.target.value
    );
    if (!match) return;
    if (!isControlled) setInternalValue(match.value);
    if (typeof onChange === "function") onChange(match.value);
  };

  return (
    <div className="hb-division-filter">
      <label className="hb-division-filter__label" htmlFor={id}>
        {label}
      </label>

      <div className="hb-division-filter__control">
        <select
          id={id}
          className="hb-division-filter__select"
          value={String(selected)}
          onChange={handleChange}
        >
          {options.map((option) => (
            <option key={String(option.value)} value={String(option.value)}>
              {option.label}
            </option>
          ))}
        </select>

        <svg
          className="hb-division-filter__chevron"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
    </div>
  );
}
