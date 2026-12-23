import { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate, Outlet, ScrollRestoration } from 'react-router';
import { LazyMotion, MotionConfig } from 'motion/react';

const loadMotionFeatures = () =>
  import('motion/react').then((mod) => mod.domMax);
import MainLayout from '../components/layout/MainLayout.jsx';
import ProtectedRoute from '../components/common/ProtectedRoute.jsx';
import HomePage from '../pages/HomePage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
import { SkeletonSection } from '../components/ui/Skeleton.jsx';

const AdminLayout = lazy(() => import('../components/layout/AdminLayout.jsx'));
const ExplorePage = lazy(() => import('../pages/ExplorePage.jsx'));
const HeritageDetailPage = lazy(() => import('../pages/HeritageDetailPage.jsx'));
const DivisionDetailPage = lazy(() => import('../pages/DivisionDetailPage.jsx'));
const DestinationsPage = lazy(() => import('../pages/DestinationsPage.jsx'));
const DestinationDetailPage = lazy(() => import('../pages/DestinationDetailPage.jsx'));
const GuidesPage = lazy(() => import('../pages/GuidesPage.jsx'));
const GuideDetailPage = lazy(() => import('../pages/GuideDetailPage.jsx'));
const GuideApplicationPage = lazy(() => import('../pages/GuideApplicationPage.jsx'));
const GuideProfilePage = lazy(() => import('../pages/GuideProfilePage.jsx'));
const MarketplacePage = lazy(() => import('../pages/MarketplacePage.jsx'));
const ProductDetailPage = lazy(() => import('../pages/ProductDetailPage.jsx'));
const CartPage = lazy(() => import('../pages/CartPage.jsx'));
const CheckoutPage = lazy(() => import('../pages/CheckoutPage.jsx'));
const OrdersPage = lazy(() => import('../pages/OrdersPage.jsx'));
const OrderDetailPage = lazy(() => import('../pages/OrderDetailPage.jsx'));
const CommunityPage = lazy(() => import('../pages/CommunityPage.jsx'));
const CommunityPostDetailPage = lazy(() => import('../pages/CommunityPostDetailPage.jsx'));
const MemberProfilePage = lazy(() => import('../pages/MemberProfilePage.jsx'));
const ProfilePage = lazy(() => import('../pages/ProfilePage.jsx'));
const VisitedDistrictsPage = lazy(() => import('../pages/VisitedDistrictsPage.jsx'));
const SellerApplicationPage = lazy(() => import('../pages/SellerApplicationPage.jsx'));
const SellerDashboardPage = lazy(() => import('../pages/SellerDashboardPage.jsx'));
const SellerProductFormPage = lazy(() => import('../pages/SellerProductFormPage.jsx'));
const SellerOrdersPage = lazy(() => import('../pages/SellerOrdersPage.jsx'));
const SellerOrderDetailPage = lazy(() => import('../pages/SellerOrderDetailPage.jsx'));
const LoginPage = lazy(() => import('../pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/RegisterPage.jsx'));
const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage.jsx'));
const AdminHeritagePage = lazy(() => import('../pages/AdminHeritagePage.jsx'));
const AdminSellersPage = lazy(() => import('../pages/AdminSellersPage.jsx'));
const AdminOrdersPage = lazy(() => import('../pages/AdminOrdersPage.jsx'));
const AdminOrderDetailPage = lazy(() => import('../pages/AdminOrderDetailPage.jsx'));
const AdminGuidesPage = lazy(() => import('../pages/AdminGuidesPage.jsx'));
const AdminCommunityPage = lazy(() => import('../pages/AdminCommunityPage.jsx'));
const AdminUsersPage = lazy(() => import('../pages/AdminUsersPage.jsx'));
const AdminDestinationsPage = lazy(() => import('../pages/AdminDestinationsPage.jsx'));
const AdminProductsPage = lazy(() => import('../pages/AdminProductsPage.jsx'));

function RouteLoadingFallback() {
  return <SkeletonSection label="Preparing page view…" />;
}

function withLazy(Component) {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Component />
    </Suspense>
  );
}

function RootShell() {
  return (
    <LazyMotion features={loadMotionFeatures}>
      <MotionConfig reducedMotion="user">
        <Outlet />
        <ScrollRestoration />
      </MotionConfig>
    </LazyMotion>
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
          { path: 'explore', element: withLazy(ExplorePage) },
          { path: 'heritage/:id', element: withLazy(HeritageDetailPage) },
          { path: 'discover', element: <Navigate to="/" replace /> },
          { path: 'discover/:divisionSlug', element: withLazy(DivisionDetailPage) },
          { path: 'destinations', element: withLazy(DestinationsPage) },
          { path: 'destinations/:slug', element: withLazy(DestinationDetailPage) },
          { path: 'guides', element: withLazy(GuidesPage) },
          {
            element: <ProtectedRoute />,
            children: [
              { path: 'guides/apply', element: withLazy(GuideApplicationPage) },
            ],
          },
          {
            element: <ProtectedRoute requiredRole="GUIDE" />,
            children: [
              { path: 'guides/me', element: withLazy(GuideProfilePage) },
            ],
          },
          { path: 'guides/:id', element: withLazy(GuideDetailPage) },
          { path: 'marketplace', element: withLazy(MarketplacePage) },
          {
            element: <ProtectedRoute />,
            children: [
              { path: 'marketplace/sell', element: withLazy(SellerApplicationPage) },
            ],
          },
          {
            element: <ProtectedRoute requiredRole="SELLER" />,
            children: [
              { path: 'marketplace/seller', element: withLazy(SellerDashboardPage) },
              {
                path: 'marketplace/seller/products/new',
                element: withLazy(SellerProductFormPage),
              },
              {
                path: 'marketplace/seller/products/:id/edit',
                element: withLazy(SellerProductFormPage),
              },
              { path: 'marketplace/seller/orders', element: withLazy(SellerOrdersPage) },
              {
                path: 'marketplace/seller/orders/:id',
                element: withLazy(SellerOrderDetailPage),
              },
            ],
          },
          { path: 'marketplace/:productSlug', element: withLazy(ProductDetailPage) },
          { path: 'community', element: withLazy(CommunityPage) },
          { path: 'community/members/:id', element: withLazy(MemberProfilePage) },
          { path: 'community/:id', element: withLazy(CommunityPostDetailPage) },
          { path: 'login', element: withLazy(LoginPage) },
          { path: 'register', element: withLazy(RegisterPage) },
          {
            element: <ProtectedRoute />,
            children: [
              { path: 'profile', element: withLazy(ProfilePage) },
              { path: 'profile/visited', element: withLazy(VisitedDistrictsPage) },
              { path: 'cart', element: withLazy(CartPage) },
              { path: 'checkout', element: withLazy(CheckoutPage) },
              { path: 'orders', element: withLazy(OrdersPage) },
              { path: 'orders/:id', element: withLazy(OrderDetailPage) },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: '/admin',
        element: (
          <ProtectedRoute requiredRole="ADMIN">
            {withLazy(AdminLayout)}
          </ProtectedRoute>
        ),
        children: [
          { index: true, element: withLazy(AdminDashboardPage) },
          { path: 'heritage', element: withLazy(AdminHeritagePage) },
          { path: 'destinations', element: withLazy(AdminDestinationsPage) },
          { path: 'products', element: withLazy(AdminProductsPage) },
          { path: 'sellers', element: withLazy(AdminSellersPage) },
          { path: 'orders', element: withLazy(AdminOrdersPage) },
          { path: 'orders/:id', element: withLazy(AdminOrderDetailPage) },
          { path: 'guides', element: withLazy(AdminGuidesPage) },
          { path: 'community', element: withLazy(AdminCommunityPage) },
          { path: 'users', element: withLazy(AdminUsersPage) },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
