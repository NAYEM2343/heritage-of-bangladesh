import { useState } from "react";
import SlidingPillTabs from "../motion/SlidingPillTabs.jsx";
import "./ExploreCategoryFilter.css";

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
        ? {
            value: category.value,
            label: category.label ?? String(category.value),
            count:
              typeof category.count === "number"
                ? category.count
                : typeof category.publishedCount === "number"
                  ? category.publishedCount
                  : undefined,
          }
        : { value: category, label: String(category) }
    ),
  ];

  const items = options.map((option) => ({
    key: String(option.value),
    label: option.label,
    count: option.count,
  }));

  const handleSelect = (nextKey) => {
    const matched = options.find((option) => String(option.value) === nextKey);
    const nextValue = matched ? matched.value : nextKey;
    if (!isControlled) setInternalValue(nextValue);
    if (typeof onChange === "function") onChange(nextValue);
  };

  return (
    <fieldset className="hb-category-filter">
      <legend className="hb-category-filter__legend">{label}</legend>
      <SlidingPillTabs
        items={items}
        activeKey={String(selected)}
        onSelect={handleSelect}
        layoutId={`hb-category-pill-${name}`}
        ariaLabel={label}
      />
    </fieldset>
  );
}
