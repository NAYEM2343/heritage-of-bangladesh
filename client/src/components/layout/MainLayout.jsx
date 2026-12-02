import { useLocation, useOutlet } from 'react-router';
import { AnimatePresence } from 'motion/react';
import SiteHeader from './SiteHeader.jsx';
import SiteFooter from './SiteFooter.jsx';
import PageTransition from '../ui/PageTransition.jsx';
import './MainLayout.css';

/**
 * Public layout shell using SiteHeader, PageTransition-wrapped route outlet, and SiteFooter.
 */
export default function MainLayout() {
  const location = useLocation();
  const outlet = useOutlet();

  return (
    <div className="hb-main-layout">
      <SiteHeader />

      <main id="main-content" className="hb-main-layout__main" tabIndex={-1}>
        <AnimatePresence mode="wait" initial={false}>
          <PageTransition key={location.pathname}>{outlet}</PageTransition>
        </AnimatePresence>
      </main>

      <SiteFooter />
    </div>
  );
}
