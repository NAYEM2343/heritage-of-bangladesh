import { useState } from 'react';
import { DIVISIONS_DATA } from '../data/homepageData.js';
import HeroExhibition from '../components/home/HeroExhibition.jsx';
import ArchivalMetricsStrip from '../components/home/ArchivalMetricsStrip.jsx';
import FeaturedCollections from '../components/home/FeaturedCollections.jsx';
import DivisionDiscovery from '../components/home/DivisionDiscovery.jsx';
import CulturalStories from '../components/home/CulturalStories.jsx';

/**
 * Primary Heritage of Bangladesh homepage preserving all approved sections.
 */
export default function HomePage() {
  const [activeDivisionId, setActiveDivisionId] = useState(DIVISIONS_DATA[0].id);

  return (
    <>
      <HeroExhibition />
      <ArchivalMetricsStrip />
      <FeaturedCollections />
      <DivisionDiscovery
        activeDivisionId={activeDivisionId}
        onSelectDivision={setActiveDivisionId}
      />
      <CulturalStories />
    </>
  );
}
