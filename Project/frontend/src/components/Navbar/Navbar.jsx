import React, { useEffect, useState } from 'react';
import { Compass, Menu, X, UserCheck, LogIn } from 'lucide-react';
import { NAV_LINKS } from '../../data/homepageData.js';
import { fetchHealthStatus } from '../../services/apiClient.js';
import './Navbar.css';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    fetchHealthStatus()
      .then((res) => {
        if (active && res?.data?.status === 'UP') {
          setApiStatus('online');
        }
      })
      .catch(() => {
        if (active) {
          setApiStatus('offline');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#top" className="navbar-brand" aria-label="Heritage of Bangladesh Home">
          <span className="brand-badge">
            <Compass size={22} />
          </span>
          <span className="brand-text">
            <strong>Heritage of Bangladesh</strong>
            <small>
              64 Districts •{' '}
              <span className={`api-status-dot is-${apiStatus}`}>
                API {apiStatus === 'online' ? 'Connected' : apiStatus === 'offline' ? 'Offline' : 'Checking'}
              </span>
            </small>
          </span>
        </a>

        <nav className={`navbar-nav ${mobileOpen ? 'is-open' : ''}`} aria-label="Primary Navigation">
          <ul className="nav-list">
            {NAV_LINKS.map((item) => (
              <li key={item.label}>
                <a href={item.href} className="nav-link" onClick={handleLinkClick}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="navbar-actions">
            <a href="#auth-login" className="btn btn-outline nav-btn" onClick={handleLinkClick}>
              <LogIn size={16} />
              <span>Login</span>
            </a>
            <a href="#auth-register" className="btn btn-primary nav-btn" onClick={handleLinkClick}>
              <UserCheck size={16} />
              <span>Join Platform</span>
            </a>
          </div>
        </nav>

        <button
          type="button"
          className="navbar-toggle"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </header>
  );
}
