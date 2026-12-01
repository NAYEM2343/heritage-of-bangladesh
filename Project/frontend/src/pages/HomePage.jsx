import React from 'react';
import Hero from '../components/Hero/Hero.jsx';
import FeaturesSection from '../components/Features/FeaturesSection.jsx';
import DivisionsPreview from '../components/DivisionsPreview/DivisionsPreview.jsx';

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturesSection />
      <DivisionsPreview />
    </>
  );
}
