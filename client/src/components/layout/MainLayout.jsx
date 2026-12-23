import { useLocation, useOutlet } from 'react-router';
import SiteHeader from './SiteHeader.jsx';
import SiteFooter from './SiteFooter.jsx';
import PageTransition from '../ui/PageTransition.jsx';
import PageMeta from '../common/PageMeta.jsx';
import EditorialProgressBar from '../motion/EditorialProgressBar.jsx';
import useOffscreenPause from '../motion/useOffscreenPause.js';
import { resolveRouteMeta } from '../../utils/routeMeta.js';
import './MainLayout.css';

export default function MainLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const routeMeta = resolveRouteMeta(location.pathname);
  const isHome = location.pathname === '/';
  const { ref: auroraRef, isVisible: isAuroraVisible } = useOffscreenPause({
    rootMargin: '80px 0px',
  });

  return (
    <div className="hb-main-layout">
      <PageMeta {...routeMeta} isFallback />
      {!isHome ? <EditorialProgressBar /> : null}
      <SiteHeader />

      <main
        id="main-content"
        className={`hb-main-layout__main${isHome ? ' hb-home-aurora' : ''}`}
        tabIndex={-1}
      >
        {isHome ? (
          <div
            ref={auroraRef}
            className={`hb-home-aurora__backdrop${isAuroraVisible ? '' : ' is-paused'}`}
            aria-hidden="true"
          />
        ) : null}
        <div className={isHome ? 'hb-home-aurora__content' : undefined}>
          <PageTransition key={location.pathname}>{outlet}</PageTransition>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
