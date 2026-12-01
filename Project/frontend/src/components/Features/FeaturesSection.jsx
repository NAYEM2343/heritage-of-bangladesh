import React from 'react';
import {
  Landmark,
  MapPin,
  Compass,
  ShoppingBag,
  BookOpen,
  Search,
  ArrowRight,
} from 'lucide-react';
import { CORE_MODULES } from '../../data/homepageData.js';
import './FeaturesSection.css';

const ICON_MAP = {
  Landmark,
  MapPin,
  Compass,
  ShoppingBag,
  BookOpen,
  Search,
};

export default function FeaturesSection() {
  return (
    <section id="features" className="section features-section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Platform Ecosystem</span>
          <h2 className="section-title">Six Integrated Pillars of Bangladesh’s Heritage</h2>
          <p className="section-subtitle">
            Built to unite cultural documentation, interactive geography, verified local tour
            guiding, artisan commerce, and traveler storytelling.
          </p>
        </div>

        <div className="features-grid">
          {CORE_MODULES.map((module) => {
            const IconComponent = ICON_MAP[module.icon] || Landmark;
            return (
              <article key={module.id} className="feature-card">
                <div className="feature-card-top">
                  <span className="feature-icon">
                    <IconComponent size={22} />
                  </span>
                  <span className="feature-tag">{module.tag}</span>
                </div>

                <h3>{module.title}</h3>
                <p>{module.description}</p>

                <a href={`#${module.id}`} className="feature-link">
                  <span>Explore Module</span>
                  <ArrowRight size={16} />
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
