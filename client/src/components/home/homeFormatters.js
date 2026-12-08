/**
 * Formats deduplicated district + division place metadata (e.g. "Dhaka" rather than "Dhaka, Dhaka").
 */
export function formatPlaceLabel(districtName, divisionName) {
  const parts = [districtName, divisionName]
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean);

  if (parts.length === 2 && parts[0].toLowerCase() === parts[1].toLowerCase()) {
    return parts[0];
  }
  return parts.join(', ');
}
