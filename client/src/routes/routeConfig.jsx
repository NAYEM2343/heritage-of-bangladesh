import { createBrowserRouter, Outlet, ScrollRestoration } from 'react-router';
import { MotionConfig } from 'motion/react';
import MainLayout from '../components/layout/MainLayout.jsx';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import HomePage from '../pages/HomePage.jsx';
import ExplorePage from '../pages/ExplorePage.jsx';
import HeritageDetailPage from '../pages/HeritageDetailPage.jsx';
import DiscoverPage from '../pages/DiscoverPage.jsx';
import DivisionDetailPage from '../pages/DivisionDetailPage.jsx';
import DestinationsPage from '../pages/DestinationsPage.jsx';
import DestinationDetailPage from '../pages/DestinationDetailPage.jsx';
import GuidesPage from '../pages/GuidesPage.jsx';
import MarketplacePage from '../pages/MarketplacePage.jsx';
import ProductDetailPage from '../pages/ProductDetailPage.jsx';
import CommunityPage from '../pages/CommunityPage.jsx';
import ProfilePage from '../pages/ProfilePage.jsx';
import AdminPreviewPage from '../pages/AdminPreviewPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';

function RootShell() {
  return (
    <MotionConfig reducedMotion="user">
      <Outlet />
      <ScrollRestoration />
    </MotionConfig>
  );
}

export const router = createBrowserRouter([
  {
    element: <RootShell />,
    children: [
      {
        path: '/',
        element: <MainLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'explore', element: <ExplorePage /> },
          { path: 'heritage/:slug', element: <HeritageDetailPage /> },
          { path: 'discover', element: <DiscoverPage /> },
          { path: 'discover/:divisionSlug', element: <DivisionDetailPage /> },
          { path: 'destinations', element: <DestinationsPage /> },
          { path: 'destinations/:slug', element: <DestinationDetailPage /> },
          { path: 'guides', element: <GuidesPage /> },
          { path: 'marketplace', element: <MarketplacePage /> },
          { path: 'marketplace/:productSlug', element: <ProductDetailPage /> },
          { path: 'community', element: <CommunityPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: '/admin',
        element: <AdminLayout />,
        children: [{ index: true, element: <AdminPreviewPage /> }],
      },
    ],
  },
]);
