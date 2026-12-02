import { useState } from "react";
import "./ExploreCategoryFilter.css";

/**
 * Single-choice heritage category filter for the Explore page.
 *
 * categories: array of strings, or objects shaped { value, label }.
 * value:      selected category value (optional; makes the component controlled).
 * onChange:   called with the selected category value (optional).
 * allValue:   the value used for the "All categories" option (default "all").
 *
 * Built on native radio inputs, so Tab, arrow keys, and screen readers
 * work without extra scripting.
 */
export default function ExploreCategoryFilter({
  categories = [],
  value,
  onChange,
  allValue = "all",
  allLabel = "All categories",
  label = "Filter by heritage category",
  name = "hb-explore-category",
}) {
  const [internalValue, setInternalValue] = useState(allValue);
  const isControlled = value !== undefined;
  const selected = isControlled ? value : internalValue;

  const options = [
    { value: allValue, label: allLabel },
    ...categories.map((category) =>
      typeof category === "object" && category !== null
        ? { value: category.value, label: category.label ?? String(category.value) }
        : { value: category, label: String(category) }
    ),
  ];

  const handleChange = (nextValue) => {
    if (!isControlled) setInternalValue(nextValue);
    if (typeof onChange === "function") onChange(nextValue);
  };

  return (
    <fieldset className="hb-category-filter">
      <legend className="hb-category-filter__legend">{label}</legend>
      <div className="hb-category-filter__list">
        {options.map((option) => (
          <label className="hb-category-filter__item" key={String(option.value)}>
            <input
              className="hb-category-filter__input"
              type="radio"
              name={name}
              value={option.value}
              checked={selected === option.value}
              onChange={() => handleChange(option.value)}
            />
            <span className="hb-category-filter__chip">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
