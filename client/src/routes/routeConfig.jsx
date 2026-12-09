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
import GuideDetailPage from '../pages/GuideDetailPage.jsx';
import GuideApplicationPage from '../pages/GuideApplicationPage.jsx';
import GuideProfilePage from '../pages/GuideProfilePage.jsx';
import MarketplacePage from '../pages/MarketplacePage.jsx';
import ProductDetailPage from '../pages/ProductDetailPage.jsx';
import CartPage from '../pages/CartPage.jsx';
import CheckoutPage from '../pages/CheckoutPage.jsx';
import OrdersPage from '../pages/OrdersPage.jsx';
import OrderDetailPage from '../pages/OrderDetailPage.jsx';
import CommunityPage from '../pages/CommunityPage.jsx';
import CommunityPostDetailPage from '../pages/CommunityPostDetailPage.jsx';
import MemberProfilePage from '../pages/MemberProfilePage.jsx';
import ProfilePage from '../pages/ProfilePage.jsx';
import SellerApplicationPage from '../pages/SellerApplicationPage.jsx';
import SellerDashboardPage from '../pages/SellerDashboardPage.jsx';
import SellerProductFormPage from '../pages/SellerProductFormPage.jsx';
import SellerOrdersPage from '../pages/SellerOrdersPage.jsx';
import SellerOrderDetailPage from '../pages/SellerOrderDetailPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import AdminDashboardPage from '../pages/AdminDashboardPage.jsx';
import AdminSellersPage from '../pages/AdminSellersPage.jsx';
import AdminOrdersPage from '../pages/AdminOrdersPage.jsx';
import AdminOrderDetailPage from '../pages/AdminOrderDetailPage.jsx';
import AdminGuidesPage from '../pages/AdminGuidesPage.jsx';
import AdminCommunityPage from '../pages/AdminCommunityPage.jsx';
import ProtectedRoute from '../components/common/ProtectedRoute.jsx';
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
          { path: 'heritage/:id', element: <HeritageDetailPage /> },
          { path: 'discover', element: <DiscoverPage /> },
          { path: 'discover/:divisionSlug', element: <DivisionDetailPage /> },
          { path: 'destinations', element: <DestinationsPage /> },
          { path: 'destinations/:slug', element: <DestinationDetailPage /> },
          { path: 'guides', element: <GuidesPage /> },
          {
            element: <ProtectedRoute />,
            children: [
              { path: 'guides/apply', element: <GuideApplicationPage /> },
            ],
          },
          {
            element: <ProtectedRoute requiredRole="GUIDE" />,
            children: [
              { path: 'guides/me', element: <GuideProfilePage /> },
            ],
          },
          { path: 'guides/:id', element: <GuideDetailPage /> },
          { path: 'marketplace', element: <MarketplacePage /> },
          {
            element: <ProtectedRoute />,
            children: [
              { path: 'marketplace/sell', element: <SellerApplicationPage /> },
            ],
          },
          {
            element: <ProtectedRoute requiredRole="SELLER" />,
            children: [
              { path: 'marketplace/seller', element: <SellerDashboardPage /> },
              {
                path: 'marketplace/seller/products/new',
                element: <SellerProductFormPage />,
              },
              {
                path: 'marketplace/seller/products/:id/edit',
                element: <SellerProductFormPage />,
              },
              { path: 'marketplace/seller/orders', element: <SellerOrdersPage /> },
              {
                path: 'marketplace/seller/orders/:id',
                element: <SellerOrderDetailPage />,
              },
            ],
          },
          { path: 'marketplace/:productSlug', element: <ProductDetailPage /> },
          { path: 'community', element: <CommunityPage /> },
          { path: 'community/members/:id', element: <MemberProfilePage /> },
          { path: 'community/:id', element: <CommunityPostDetailPage /> },
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          {
            element: <ProtectedRoute />,
            children: [
              { path: 'profile', element: <ProfilePage /> },
              { path: 'cart', element: <CartPage /> },
              { path: 'checkout', element: <CheckoutPage /> },
              { path: 'orders', element: <OrdersPage /> },
              { path: 'orders/:id', element: <OrderDetailPage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: '/admin',
        element: (
          <ProtectedRoute requiredRole="ADMIN">
            <AdminLayout />
          </ProtectedRoute>
        ),
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: 'sellers', element: <AdminSellersPage /> },
          { path: 'orders', element: <AdminOrdersPage /> },
          { path: 'orders/:id', element: <AdminOrderDetailPage /> },
          { path: 'guides', element: <AdminGuidesPage /> },
          { path: 'community', element: <AdminCommunityPage /> },
        ],
      },
    ],
  },
]);
