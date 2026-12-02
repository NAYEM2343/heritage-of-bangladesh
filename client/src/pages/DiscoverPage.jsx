import DiscoverIntro from '../components/discover/DiscoverIntro.jsx';
import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';

export default function DiscoverPage() {
  return (
    <>
      <DiscoverIntro />
      <RoutePlaceholder
        eyebrow="ARCHIVE ROUTE · REGIONAL ATLAS"
        title="Discover Bangladesh"
        banglaTitle="বাংলাদেশ পরিচিতি"
        routePath="/discover"
      />
    </>
  );
}
