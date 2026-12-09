import { useLocation, useOutlet } from 'react-router';
import { AnimatePresence } from 'motion/react';
import SiteHeader from './SiteHeader.jsx';
import SiteFooter from './SiteFooter.jsx';
import PageTransition from '../ui/PageTransition.jsx';
import PageMeta from '../common/PageMeta.jsx';
import { resolveRouteMeta } from '../../utils/routeMeta.js';
import './MainLayout.css';

/**
 * Public layout shell using SiteHeader, PageTransition-wrapped route outlet, and SiteFooter.
 */
export default function MainLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const routeMeta = resolveRouteMeta(location.pathname);

  return (
    <div className="hb-main-layout">
      <PageMeta {...routeMeta} isFallback />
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
