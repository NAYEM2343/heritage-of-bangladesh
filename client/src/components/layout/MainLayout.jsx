import { useLocation, useOutlet } from 'react-router';
import SiteHeader from './SiteHeader.jsx';
import SiteFooter from './SiteFooter.jsx';
import SpotlightEffect from '../ui/SpotlightEffect.jsx';
import ScrollProgress from '../ui/ScrollProgress.jsx';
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
      <ScrollProgress />
      <SpotlightEffect />
      <PageMeta {...routeMeta} isFallback />
      <SiteHeader />

      <main id="main-content" className="hb-main-layout__main" tabIndex={-1}>
        <PageTransition key={location.pathname}>{outlet}</PageTransition>
      </main>

      <SiteFooter />
    </div>
  );
}
