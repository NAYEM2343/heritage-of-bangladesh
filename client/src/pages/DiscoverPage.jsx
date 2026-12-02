import DiscoverIntro from '../components/discover/DiscoverIntro.jsx';
import DiscoverPathways from '../components/discover/DiscoverPathways.jsx';
import DiscoverFeaturedStories from '../components/discover/DiscoverFeaturedStories.jsx';
import DiscoverHeritageCategories from '../components/discover/DiscoverHeritageCategories.jsx';
import DiscoverRegionalHighlights from '../components/discover/DiscoverRegionalHighlights.jsx';
import DiscoverHeritageTimeline from '../components/discover/DiscoverHeritageTimeline.jsx';
import DiscoverCulturalNote from '../components/discover/DiscoverCulturalNote.jsx';

export default function DiscoverPage() {
  return (
    <>
      <DiscoverIntro />
      <DiscoverPathways />
      <DiscoverFeaturedStories />
      <DiscoverHeritageCategories />
      <DiscoverRegionalHighlights />
      <DiscoverHeritageTimeline />
      <DiscoverCulturalNote />
    </>
  );
}
