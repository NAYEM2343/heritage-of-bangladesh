import './IndexRow.css';

/**
 * Archival index row for representative districts within a division.
 */
export default function IndexRow({ district }) {
  return (
    <li className="hb-index-row">
      <div className="hb-index-row__code hb-mono">{district.code}</div>

      <div className="hb-index-row__main">
        <div className="hb-index-row__heading">
          <span className="hb-index-row__name">{district.name}</span>
          <span className="hb-index-row__bn hb-bn" lang="bn">
            {district.banglaName}
          </span>
        </div>
        <p className="hb-index-row__focus">{district.focus}</p>
      </div>

      <div className="hb-index-row__status">
        <span className="hb-index-row__badge hb-mono">{district.status}</span>
      </div>
    </li>
  );
}
