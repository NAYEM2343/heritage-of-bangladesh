import React, { useState } from 'react';
import { Search, Map, Compass, Sparkles } from 'lucide-react';
import { HERO_STATS, HERITAGE_PILLARS } from '../../data/homepageData.js';
import './Hero.css';

export default function Hero() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [searchNotice, setSearchNotice] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchNotice(`Showing all districts under "${selectedCategory}".`);
      return;
    }
    setSearchNotice(`Ready to search "${trimmed}" in ${selectedCategory} across 64 districts.`);
  };

  return (
    <section id="top" className="hero">
      <div className="container hero-grid">
        <div className="hero-content">
          <div className="hero-pill">
            <Sparkles size={15} />
            <span>Discover, Explore, Experience &amp; Preserve</span>
          </div>

          <h1 className="hero-title">
            Every Story, Landmark &amp; Craft of <span>Bangladesh’s 64 Districts</span> in One Place.
          </h1>

          <p className="hero-description">
            Explore regional history, agriculture, traditional foods, folk music, interactive maps,
            verified local tour guides, and authentic artisan marketplaces across all eight divisions.
          </p>

          <form className="hero-search" onSubmit={handleSearchSubmit}>
            <div className="hero-search-input">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Search district, food, landmark, or craft (e.g., Sylhet, Jamdani)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search heritage, districts, or products"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by heritage category"
            >
              <option value="All Categories">All Categories</option>
              {HERITAGE_PILLARS.map((pillar) => (
                <option key={pillar} value={pillar}>
                  {pillar}
                </option>
              ))}
            </select>

            <button type="submit" className="btn btn-accent">
              Explore
            </button>
          </form>

          {searchNotice && <p className="hero-search-feedback">{searchNotice}</p>}

          <div className="hero-cta-group">
            <a href="#divisions" className="btn btn-primary">
              <Compass size={18} />
              <span>Browse 64 Districts</span>
            </a>
            <a href="#features" className="btn btn-outline">
              <Map size={18} />
              <span>Explore Platform Modules</span>
            </a>
          </div>
        </div>

        <aside className="hero-panel" aria-label="Platform Highlights">
          <div className="hero-card-main">
            <span className="hero-card-badge">Unified Heritage Ecosystem</span>
            <h2>From Teknaf to Tetulia</h2>
            <p>
              Connecting cultural preservation with sustainable rural tourism, verified local
              guides, and direct artisan commerce.
            </p>

            <div className="pillar-tags">
              {HERITAGE_PILLARS.map((item) => (
                <span key={item} className="pillar-tag">
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="hero-stats-grid">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="hero-stat-card">
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
