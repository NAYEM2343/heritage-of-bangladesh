import './Statement.css';

function formatListOfScopes({
  divisionsCount,
  districtsTotal,
  heritageTotal,
  categoriesTotal,
  destinationsTotal,
}) {
  const parts = [];

  if (Number.isInteger(divisionsCount) && Number.isInteger(districtsTotal)) {
    parts.push(`${divisionsCount} administrative divisions and ${districtsTotal} districts`);
  } else if (Number.isInteger(divisionsCount)) {
    parts.push(`${divisionsCount} administrative divisions`);
  } else if (Number.isInteger(districtsTotal)) {
    parts.push(`${districtsTotal} districts`);
  }

  if (Number.isInteger(heritageTotal)) {
    const recordWord = heritageTotal === 1 ? 'heritage record' : 'heritage records';
    const catPart = Number.isInteger(categoriesTotal)
      ? ` across ${categoriesTotal} categories`
      : '';
    parts.push(`${heritageTotal} published ${recordWord}${catPart}`);
  }

  if (Number.isInteger(destinationsTotal)) {
    const destWord = destinationsTotal === 1 ? 'mapped destination' : 'mapped destinations';
    parts.push(`${destinationsTotal} ${destWord}`);
  }

  if (parts.length === 0) {
    return 'Maintained as a unified public monograph documenting the cultural heritage, historic districts, and regional geography of Bangladesh.';
  }

  const joined =
    parts.length === 1
      ? parts[0]
      : parts.length === 2
        ? `${parts[0]} and ${parts[1]}`
        : `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;

  return `Maintained as a unified public monograph documenting the cultural heritage and geography of Bangladesh — currently encompassing ${joined}.`;
}

/**
 * Concise editorial statement integrating verified live scope totals inline.
 */
export default function Statement({
  divisionsCount,
  districtsTotal,
  heritageTotal,
  categoriesTotal,
  destinationsTotal,
}) {
  const text = formatListOfScopes({
    divisionsCount,
    districtsTotal,
    heritageTotal,
    categoriesTotal,
    destinationsTotal,
  });

  return (
    <section className="hb-statement" aria-label="Archive overview">
      <div className="hb-statement__container">
        <p className="hb-lead hb-statement__text">{text}</p>
      </div>
    </section>
  );
}
