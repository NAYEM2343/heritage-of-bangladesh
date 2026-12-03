import DestinationsIntro from '../components/destinations/DestinationsIntro.jsx';
import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';

export default function DestinationsPage() {
  return (
    <>
      <DestinationsIntro />
      <RoutePlaceholder
        eyebrow="ARCHIVE ROUTE · TRAVEL & SITES"
        title="Destinations"
        banglaTitle="ভ্রমণ গন্তব্য"
        routePath="/destinations"
      />
    </>
  );
}
