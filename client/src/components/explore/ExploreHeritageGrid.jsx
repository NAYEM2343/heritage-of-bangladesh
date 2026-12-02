import { Children } from "react";
import "./ExploreHeritageGrid.css";

/**
 * Responsive grid for Explore page records.
 *
 * children: the items to lay out (each child becomes one list item)
 * columns:  number of columns on large screens, 1 to 4 (default 3)
 * label:    optional accessible name for the list, e.g. "Heritage records"
 *
 * Layout: 1 column on small screens, up to 2 on tablets, and `columns`
 * on large screens.
 */
export default function ExploreHeritageGrid({ children, columns = 3, label }) {
  const items = Children.toArray(children);
  if (items.length === 0) return null;

  const safeColumns = Math.min(4, Math.max(1, Math.round(Number(columns)) || 3));

  return (
    <ul
      className={`hb-explore-heritage-grid hb-explore-heritage-grid--cols-${safeColumns}`}
      role="list"
      aria-label={label}
    >
      {items.map((child, index) => (
        <li
          className="hb-explore-heritage-grid__item"
          key={child.key ?? index}
        >
          {child}
        </li>
      ))}
    </ul>
  );
}
