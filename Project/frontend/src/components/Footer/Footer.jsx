import React from 'react';
import { Compass, Globe, ShieldCheck, CreditCard } from 'lucide-react';
import './Footer.css';

export default function Footer() {
  return (
    <footer id="journey" className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="footer-logo">
            <Compass size={22} />
            <strong>Heritage of Bangladesh</strong>
          </div>
          <p>
            A unified digital heritage, tourism, and local commerce platform connecting all 8
            divisions and 64 districts of Bangladesh.
          </p>
          <div className="footer-badges">
            <span>
              <Globe size={14} /> 64 Districts
            </span>
            <span>
              <ShieldCheck size={14} /> Verified Guides &amp; Sellers
            </span>
            <span>
              <CreditCard size={14} /> bKash • Nagad • Card
            </span>
          </div>
        </div>

        <div className="footer-col">
          <h4>Explore Heritage</h4>
          <ul>
            <li><a href="#divisions">Eight Divisions &amp; 64 Districts</a></li>
            <li><a href="#features">History, Geography &amp; Landmarks</a></li>
            <li><a href="#features">Agriculture, Fruits &amp; Flowers</a></li>
            <li><a href="#features">Traditional Food, Music &amp; Arts</a></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Travel &amp; Commerce</h4>
          <ul>
            <li><a href="#features">Interactive Bangladesh Map</a></li>
            <li><a href="#features">Personal Trip Planner</a></li>
            <li><a href="#features">Local Tour Guide Booking</a></li>
            <li><a href="#features">Regional Artisan Marketplace</a></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Community &amp; Roles</h4>
          <ul>
            <li><a href="#journey">My Bangladesh Journey Tracker</a></li>
            <li><a href="#journey">Travel Stories &amp; Reviews</a></li>
            <li><a href="#auth-register">Become a Verified Guide</a></li>
            <li><a href="#auth-register">Register as Regional Seller</a></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>&copy; {new Date().getFullYear()} Heritage of Bangladesh (Team NAYSHE • CSE346.6). All rights reserved.</p>
          <p>Preserving Culture • Empowering Local Communities</p>
        </div>
      </div>
    </footer>
  );
}
