# Admin Panel Overview & Audit — Heritage of Bangladesh

## 1. Executive Summary

The Heritage of Bangladesh admin panel is a functional, role-protected workspace built with React 19, React Router, and Express/MySQL. It is mounted under `/admin` using a dedicated `AdminLayout` shell and backed by 19 routes in `server/src/modules/admin/admin.routes.js` plus 6 duplicate/delete routes in `server/src/modules/heritage/heritage.routes.js` (**25 admin-protected endpoint definitions across 20 unique backend operations**).

- **Working Admin Pages:** 7 active pages (`AdminDashboardPage`, `AdminHeritagePage`, `AdminSellersPage`, `AdminOrdersPage`, `AdminOrderDetailPage`, `AdminGuidesPage`, `AdminCommunityPage`) plus 1 shared form component (`AdminHeritageForm`) and 1 unused leftover stub (`AdminPreviewPage.jsx`).
- **Backend Admin Protection:** All `/api/admin/*` routes use `authenticateToken` (which refreshes live `roles` and `account_status` from MySQL on every request, eliminating stale JWT role risk) plus `authorizeRoles('ADMIN')` and global cookie CSRF protection (`protectCookieMutations` on `/api`).
- **Overall Readiness:** **Solid MVP / Partial Platform Coverage.** Core workflows for Heritage Records (full CRUD), Seller Review, Guide Application Review, Marketplace Order Fulfillment, and Community Moderation/Reports are implemented end-to-end. Major gaps remain for **Destinations CRUD**, **Users & Roles management**, **Marketplace Products administration**, **Guide Directory & Bookings oversight**, and a few orphaned backend detail endpoints.

---

## 2. Frontend Routes, Entry Points & Role Guards

All routes are defined in `client/src/routes/routeConfig.jsx` (note: `client/src/App.jsx` only wraps `AuthProvider` and `RouterProvider`).

| Route Path | Component File Path | Guard / Role Check | Navigation Entry Points |
| :--- | :--- | :--- | :--- |
| `/admin` | `client/src/pages/AdminDashboardPage.jsx` | `<ProtectedRoute requiredRole="ADMIN">` via `AdminLayout` | `SiteHeader.jsx` (L261), `MobileNavDrawer.jsx` (L211), `ProfilePage.jsx` (L936), `AdminLayout.jsx` (`Overview` nav pill) |
| `/admin/heritage` | `client/src/pages/AdminHeritagePage.jsx` | `<ProtectedRoute requiredRole="ADMIN">` via `AdminLayout` | `AdminLayout.jsx` (`Heritage Records`), `AdminDashboardPage.jsx` (`Heritage Records` stat card & `Manage Heritage Records` button) |
| `/admin/sellers` | `client/src/pages/AdminSellersPage.jsx` | `<ProtectedRoute requiredRole="ADMIN">` via `AdminLayout` | `AdminLayout.jsx` (`Seller Review`), `AdminDashboardPage.jsx` (`Review Seller Applications` button) |
| `/admin/orders` | `client/src/pages/AdminOrdersPage.jsx` | `<ProtectedRoute requiredRole="ADMIN">` via `AdminLayout` | `AdminLayout.jsx` (`Orders`), `AdminDashboardPage.jsx` (`Manage Orders` button), `AdminOrderDetailPage.jsx` back link |
| `/admin/orders/:id` | `client/src/pages/AdminOrderDetailPage.jsx` | `<ProtectedRoute requiredRole="ADMIN">` via `AdminLayout` | Row/action links from `AdminOrdersPage.jsx` |
| `/admin/guides` | `client/src/pages/AdminGuidesPage.jsx` | `<ProtectedRoute requiredRole="ADMIN">` via `AdminLayout` | `AdminLayout.jsx` (`Guide Review`), `AdminDashboardPage.jsx` (`Review Guide Applications` button) |
| `/admin/community` | `client/src/pages/AdminCommunityPage.jsx` | `<ProtectedRoute requiredRole="ADMIN">` via `AdminLayout` | `AdminLayout.jsx` (`Community`), `AdminDashboardPage.jsx` (`Moderate Community` button) |
| `/admin/*` | `client/src/pages/NotFoundPage.jsx` | `<ProtectedRoute requiredRole="ADMIN">` via `AdminLayout` | Catch-all for unknown `/admin/*` paths |

**Note on `CommandQuickJump.jsx`:** No `/admin` quick-jump entries are registered in `CommandQuickJump.jsx`.

**Guard behavior (`client/src/components/common/ProtectedRoute.jsx`):**
- Shows a `Verifying Access` shell while auth state loads.
- Redirects unauthenticated visitors to `/login` with `state.from` preserved (checked by `isSafeInternalPath`).
- Renders an HTTP 403 `Access Denied` card if the authenticated user does not hold the `ADMIN` role.

---

## 3. Admin Pages & UI Features Inventory

### `AdminLayout` (Shell)
- **Files:** `client/src/components/layout/AdminLayout.jsx`, `client/src/components/layout/AdminLayout.css`
- **Features:** Sticky dark topbar with `HERITAGE ARCHIVE · ADMIN WORKSPACE` brand mark, spring-animated active nav pills (`Overview`, `Heritage Records`, `Seller Review`, `Orders`, `Guide Review`, `Community`), `ThemeToggle`, `Sign out` button, `Public Site` exit link, `EditorialProgressBar`, `PageMeta` (`noIndex`), and `PageTransition` outlet wrapper.
- **Status:** `Working End-to-End`

### `AdminDashboardPage`
- **Files:** `client/src/pages/AdminDashboardPage.jsx`, `client/src/pages/AdminDashboardPage.css`
- **Features:** Displays authenticated admin email, 8 live animated KPI cards (`ArchivalCountUp`): Users, Districts, Heritage Records (published/draft/archived breakdown), Community Posts (approved/pending), Seller Applications (pending/approved), Marketplace Orders (total/pending), Guide Applications (pending/verified), Community Moderation (open reports). Includes loading/error/retry states, `Refresh Overview` button, and quick-action buttons to each `/admin/*` section plus `/profile`.
- **Status:** `Working End-to-End` (Minor UX gap: only the `Heritage Records` KPI card is clickable; the other 7 stat cards are static `<div>` elements even where corresponding admin pages exist.)

### `AdminHeritagePage` & `AdminHeritageForm`
- **Files:** `client/src/pages/AdminHeritagePage.jsx`, `client/src/pages/AdminHeritagePage.css`, `client/src/components/admin/AdminHeritageForm.jsx`, `client/src/components/admin/AdminHeritageForm.css`
- **Features:** Status filter tabs (`All`, `Published`, `Draft`, `Archived`), category/division/district dropdown filters (cascading district list by division), sort options (`newest`, `oldest`, `title_asc`, `title_desc`), keyword search, server-side pagination (`PAGE_SIZE = 15`), record detail panel with timestamp & JSON preview, create/edit form (`AdminHeritageForm`) supporting metadata, attributes JSON, and up to 20 safe-URL image rows (`isSafeImageUrl`), workflow status transition buttons, and two-step delete confirmation (`confirmDeleteId`).
- **Status:** `Working End-to-End` (Note: `deleteAdminHeritageRecord` calls `DELETE /api/heritage/:id` rather than an `/api/admin/heritage/:id` alias.)

### `AdminSellersPage`
- **Files:** `client/src/pages/AdminSellersPage.jsx`, `client/src/pages/AdminSellersPage.css`
- **Features:** Status tabs (`PENDING`, `APPROVED`, `REJECTED`, `ALL`), keyword search, pagination (`PAGE_SIZE = 15`), master-detail selection pane, review notes textarea, approve/reject decision buttons, inline success/error feedback, and loading/error/retry states.
- **Status:** `Working End-to-End` (Note: detail pane uses list item data directly; `fetchAdminSellerApplicationById` in `adminService.js` is not invoked.)

### `AdminOrdersPage`
- **Files:** `client/src/pages/AdminOrdersPage.jsx`, `client/src/pages/AdminOrdersPage.css`
- **Features:** Fulfillment status filter chips (`ORDER_STATUS_FILTERS`), search input, Seller ID numeric filter with client-side positive-integer validation, clear-filters action, server-side pagination (`PAGE_SIZE = 10`), loading/error/retry states, and navigation to `/admin/orders/:id`.
- **Status:** `Working End-to-End`

### `AdminOrderDetailPage`
- **Files:** `client/src/pages/AdminOrderDetailPage.jsx`, `client/src/pages/AdminOrderDetailPage.css`
- **Features:** Full order detail view (buyer info, shipping address, district/division summary, item thumbnails & pricing), lifecycle transition buttons driven by `FULFILLMENT_TRANSITIONS` / `FULFILLMENT_ACTION_LABELS`, two-step cancel confirmation (`confirmCancel`), inline alerts, and loading/not-found/error/retry states.
- **Status:** `Working End-to-End`

### `AdminGuidesPage`
- **Files:** `client/src/pages/AdminGuidesPage.jsx`, `client/src/pages/AdminGuidesPage.css`
- **Features:** Status tabs (`PENDING`, `APPROVED`, `REJECTED`, `ALL`), search form, pagination (`PAGE_SIZE = 15`), per-card reviewer notes textarea (`notesById`), approve/reject buttons with server-side self-review protection message, and loading/error feedback.
- **Status:** `Working End-to-End` (Scope limitation: reviews `guide_verification` applications only — does not manage active verified guides, availability, or `guide_bookings`.)

### `AdminCommunityPage`
- **Files:** `client/src/pages/AdminCommunityPage.jsx`, `client/src/pages/AdminCommunityPage.css`
- **Features:** Two-tab workspace (`posts` and `reports`):
  - **Posts tab:** Moderation status tabs (`ALL`, `PENDING`, `APPROVED`, `REJECTED`), keyword search, pagination (`PAGE_SIZE = 15`), approve/reject/pending moderation actions.
  - **Reports tab:** Status tabs (`OPEN`, `RESOLVED`, `DISMISSED`, `ALL`), target-type filter (`ALL`, `POST`, `COMMENT`), pagination (`PAGE_SIZE = 15`), resolve/dismiss actions, and two-step confirmation for `remove_target` (`confirmRemoveReportId`).
- **Status:** `Working End-to-End`

### `AdminPreviewPage` (Unused Legacy Stub)
- **File:** `client/src/pages/AdminPreviewPage.jsx`
- **Features:** Renders a static `RoutePlaceholder` labeled `Admin Preview` (`প্রশাসনিক পূর্বরূপ`) from Phase 1B.
- **Status:** `UI Only / Stubbed` (Not imported or routed anywhere in `routeConfig.jsx`.)

---

## 4. Backend Admin Endpoints Inventory

Global CSRF middleware (`protectCookieMutations`) is mounted on `/api` in `server/src/app.js` (L44). Every route in `server/src/modules/admin/admin.routes.js` inherits `router.use(authenticateToken, authorizeRoles('ADMIN'))` (L13).

| Method & Path | Middleware Stack | Controller / Service File | DB Tables Touched | Wired in Frontend? |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/admin/overview` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `admin.controller.js` / `admin.service.js` | `users`, `districts`, `heritage_records`, `community_posts`, `seller_verification`, `sellers`, `orders`, `guide_verification`, `guides`, `reports` | Yes (`fetchAdminOverview`) |
| `GET /api/admin/heritage` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`listAdmin`) | `heritage_records`, `heritage_categories`, `districts`, `divisions`, `heritage_images` | Yes (`fetchAdminHeritageRecords`) |
| `GET /api/admin/heritage/:id` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`getAdminById`) | `heritage_records`, `heritage_categories`, `districts`, `divisions`, `heritage_images` | Yes (`fetchAdminHeritageRecordById`) |
| `POST /api/admin/heritage` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`create`) | `heritage_records`, `heritage_images` | Yes (`createAdminHeritageRecord`) |
| `PUT /api/admin/heritage/:id` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`update`) | `heritage_records`, `heritage_images` | Yes (`updateAdminHeritageRecord`) |
| `PATCH /api/admin/heritage/:id/status` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`updateStatus`) | `heritage_records` | Yes (`updateAdminHeritageStatus`) |
| `GET /api/heritage/admin/records` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`listAdmin`) | `heritage_records`, `heritage_categories`, `districts`, `divisions`, `heritage_images` | No (duplicate alias of `/api/admin/heritage`) |
| `GET /api/heritage/admin/records/:id` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`getAdminById`) | `heritage_records`, `heritage_categories`, `districts`, `divisions`, `heritage_images` | No (duplicate alias of `/api/admin/heritage/:id`) |
| `PATCH /api/heritage/admin/records/:id/status` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`updateStatus`) | `heritage_records` | No (duplicate alias) |
| `POST /api/heritage` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`create`) | `heritage_records`, `heritage_images` | No (duplicate alias) |
| `PUT /api/heritage/:id` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`update`) | `heritage_records`, `heritage_images` | No (duplicate alias) |
| `DELETE /api/heritage/:id` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `heritage.controller.js` (`remove`) | `heritage_records`, `heritage_images` | Yes (`deleteAdminHeritageRecord`) |
| `GET /api/admin/community/posts` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `admin.controller.js` / `admin.service.js` | `community_posts`, `users`, `districts`, `post_images` | Yes (`fetchAdminCommunityPosts`) |
| `GET /api/admin/community/posts/:id` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `admin.controller.js` / `admin.service.js` | `community_posts`, `users`, `districts`, `post_images`, `post_comments` | **No** |
| `PATCH /api/admin/community/posts/:id/moderate` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `admin.controller.js` / `admin.service.js` | `community_posts` | Yes (`moderateAdminCommunityPost`) |
| `GET /api/admin/community/reports` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `admin.controller.js` / `admin.service.js` | `reports`, `community_posts`, `post_comments`, `users` | Yes (`fetchAdminCommunityReports`) |
| `PATCH /api/admin/community/reports/:id/review` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `admin.controller.js` / `admin.service.js` | `reports`, `community_posts`, `post_comments` | Yes (`reviewAdminCommunityReport`) |
| `GET /api/admin/sellers/applications` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `seller.controller.js` (`listApplicationsAdmin`) | `seller_verification`, `sellers`, `users`, `districts` | Yes (`fetchAdminSellerApplications`) |
| `GET /api/admin/sellers/applications/:id` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `seller.controller.js` (`getApplicationByIdAdmin`) | `seller_verification`, `sellers`, `users`, `districts` | Service exists (`fetchAdminSellerApplicationById`), **not called by UI** |
| `PATCH /api/admin/sellers/applications/:id/review` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `seller.controller.js` (`reviewApplicationAdmin`) | `seller_verification`, `sellers`, `user_roles`, `roles` | Yes (`reviewAdminSellerApplication`) |
| `GET /api/admin/guides/applications` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `guideApplication.controller.js` (`listApplicationsAdmin`) | `guide_verification`, `guides`, `users`, `districts` | Yes (`fetchAdminGuideApplications`) |
| `GET /api/admin/guides/applications/:id` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `guideApplication.controller.js` (`getApplicationByIdAdmin`) | `guide_verification`, `guides`, `users`, `districts` | **No** |
| `PATCH /api/admin/guides/applications/:id/review` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `guideApplication.controller.js` (`reviewApplicationAdmin`) | `guide_verification`, `guides`, `user_roles`, `roles` | Yes (`reviewAdminGuideApplication`) |
| `GET /api/admin/orders` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `orderManagement.controller.js` (`listAdminOrders`) | `orders`, `order_items`, `users`, `sellers` | Yes (`fetchAdminOrders`) |
| `GET /api/admin/orders/:id` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `orderManagement.controller.js` (`getAdminOrderById`) | `orders`, `order_items`, `users`, `shipping_addresses`, `districts`, `divisions` | Yes (`fetchAdminOrderById`) |
| `PATCH /api/admin/orders/:id/status` | `protectCookieMutations`, `authenticateToken`, `authorizeRoles('ADMIN')` | `orderManagement.controller.js` (`updateAdminOrderStatus`) | `orders` | Yes (`updateAdminOrderStatus`) |

*Note: No `DELETE /api/admin/heritage/:id` exists in `admin.routes.js`; deletion is mounted only at `DELETE /api/heritage/:id`.*

---

## 5. Module-by-Module Capability Matrix

| Module | Primary DB Tables (`01_canonical_schema.sql`) | Current Support | Details |
| :--- | :--- | :--- | :--- |
| Overview / KPI Dashboard | Aggregate counts across core tables | **Read Only** | 8 live KPI cards with retry & refresh; no time-series charts or activity logs (`activity_logs` unused in admin UI). |
| Heritage Archive | `heritage_records`, `heritage_images`, `heritage_categories` | **Full CRUD** | List, filter, search, paginate, create, edit, status transitions (`Draft`/`Published`/`Archived`), and delete with confirmation. |
| Destinations & 64-District Atlas | `tourist_destinations`, `destination_images`, `destination_categories`, `districts`, `divisions` | **Missing** | Public read-only routes only (`/api/destinations`, `/api/districts`, `/api/divisions`). Zero admin create/edit/delete endpoints or UI. |
| Guide Applications, Directory & Bookings | `guides`, `guide_verification`, `guide_expertise`, `guide_availability`, `guide_bookings` | **Approval Only** | Admins can list and approve/reject `guide_verification` applications. No admin UI/API for managing active guides, disabling profiles, or viewing `guide_bookings`. |
| Seller Applications | `sellers`, `seller_verification` | **Approval Only** | Admins can list and approve/reject `seller_verification` applications. No admin toggle to suspend/deactivate an already-approved seller. |
| Marketplace Products & Orders | `products`, `product_images`, `product_categories`, `orders`, `order_items`, `payments`, `refunds` | **Partial** | Orders support list, filter, detail view, and lifecycle status transitions. **Products**, **payments**, and **refunds** have zero admin management endpoints or UI. |
| Community Moderation | `community_posts`, `post_comments`, `post_images`, `reports` | **Full CRUD (Moderation)** | Post status moderation (`PENDING`/`APPROVED`/`REJECTED`) and report review (`RESOLVED`/`DISMISSED` with optional `remove_target` for posts/comments). |
| Users & Roles | `users`, `user_profiles`, `user_roles`, `roles` | **Missing** | Only aggregate `users_count` appears on `/admin`. No user list, search, suspension/ban toggle, or role assignment UI/API. |

---

## 6. Bugs, Gaps, UX Issues & Security Findings

### Orphaned Backend Endpoints & Unused Files
- `GET /api/admin/community/posts/:id` (`admin.routes.js:27`) has no frontend service call or detail drawer.
- `GET /api/admin/guides/applications/:id` (`admin.routes.js:39`) has no frontend service call or detail view.
- `fetchAdminSellerApplicationById` (`client/src/services/adminService.js:38`) is exported but never called in `AdminSellersPage.jsx`.
- `client/src/pages/AdminPreviewPage.jsx` is an unused Phase 1B stub leftover in `client/src/pages/`.
- `DELETE /api/heritage/:id` exists in `heritage.routes.js:24` without a matching `/api/admin/heritage/:id` alias, making the `/api/admin/heritage` route surface inconsistent.

### Missing Admin Capabilities & Schema Tables Unused by Admin
- No admin CRUD for **`tourist_destinations`** / **`destination_images`** or **`products`** / **`product_images`**.
- No admin management for **`users`** / **`user_roles`** (cannot suspend abusive accounts or promote/demote roles from the UI).
- No admin oversight for **`guide_bookings`**, **`payments`**, **`refunds`**, or **`activity_logs`**.
- No **`CommandQuickJump.jsx`** shortcut entries for `/admin*` routes (even for authenticated admins).

### UX & Accessibility Issues
- On `AdminDashboardPage.jsx`, only the `Heritage Records` KPI card is wrapped in `<Link>`; the other 7 stat cards (`Community Posts`, `Seller Applications`, `Marketplace Orders`, `Guide Applications`, `Community Moderation`) are non-interactive `<div>` elements despite having dedicated admin pages.
- `AdminOrdersPage.jsx` requires manually typing a numeric `seller_id` instead of providing a seller dropdown or name-based selector.
- `AdminGuidesPage.jsx` has no split detail pane (unlike `AdminSellersPage.jsx`) and does not fetch full application details via `/api/admin/guides/applications/:id`.
- `AdminSellersPage.jsx` and `AdminGuidesPage.jsx` do not sync filter tabs, search query, or page number to URL query params (filters reset on browser refresh).

### Security & Test Coverage Findings
- **Strengths verified:**
  - `authenticateToken` (`server/src/middleware/auth.middleware.js:52-70`) fetches live `account_status` and `roles` from MySQL on every authenticated request — **stale JWT roles are mitigated** for protected endpoints.
  - `protectCookieMutations` enforces CSRF validation across `/api/*` mutations.
  - Self-review is blocked server-side (`403`) on both guide and seller application reviews and covered by automated tests.
  - Registration tests verify clients cannot self-assign `ADMIN` role.
- **Minor / Structural Risks:**
  - `optionalAuthenticateToken` (`server/src/middleware/auth.middleware.js:81-93`) trusts the decoded JWT payload without refreshing `account_status`/`roles` from DB (acceptable for public reads like `GET /api/guides/:id`, but should never be used on admin or mutating endpoints).
  - Duplicate route mounts between `heritage.routes.js` (`/api/heritage/admin/*`, `POST/PUT/DELETE /api/heritage`) and `admin.routes.js` (`/api/admin/heritage/*`) increase maintenance surface.
  - **Test Coverage Gaps:** `server/tests/` covers auth/RBAC, CSRF, seller review, guide review, and community report review, but lacks dedicated integration tests for `AdminHeritage` CRUD/status validation edge cases, `DELETE /api/heritage/:id`, and `GET /api/admin/orders` / `PATCH /api/admin/orders/:id/status` admin paths.

---

## 7. Recommended Upgrade Priorities

1. **Remove unused legacy stub & unify Heritage routes:** Delete `client/src/pages/AdminPreviewPage.jsx`, add `DELETE /api/admin/heritage/:id` in `admin.routes.js` (and point `deleteAdminHeritageRecord` to it).
2. **Add Users & Roles Management (`/admin/users`):** Build paginated user directory with `account_status` (`ACTIVE`/`SUSPENDED`) toggle and safe role assignment, blocking self-demotion and self-deactivation server-side.
3. **Add Destinations CRUD (`/admin/destinations`):** Let admins create, edit, publish/unpublish, and manage images for `tourist_destinations` so the 64-district atlas does not depend on CLI seed scripts.
4. **Add Marketplace Product Moderation (`/admin/products`) & Seller Suspension:** Allow admins to unpublish policy-violating products and deactivate approved sellers cleanly.
5. **Make KPI Cards Clickable & Sync Admin Filters to URL:** Link all actionable `AdminDashboardPage` cards to their respective `/admin/*` views and persist tab/search/page state in URL query parameters.
6. **Add Guide Bookings Oversight & Seller Picker:** Surface `guide_bookings` inside `/admin/guides` (tabbed alongside applications) and replace raw `seller_id` input in `AdminOrdersPage` with a searchable seller selector.
7. **Expand Admin Integration Tests:** Add targeted tests for heritage CRUD/delete, order status transitions, and future user/destination admin endpoints.

---

## 8. Post-Audit Upgrade Changelog

Completed upgrades closing the audit gaps above:

- **Cleanup & Route Unification:**
  - Deleted unused legacy stub `client/src/pages/AdminPreviewPage.jsx`.
  - Added `DELETE /api/admin/heritage/:id` in `server/src/modules/admin/admin.routes.js` (preserving `heritageController.remove` policy returning `403`) and pointed `deleteAdminHeritageRecord` in `client/src/services/adminService.js` to `/api/admin/heritage/:id`.
  - Updated `GET /api/admin/overview` to include `destinations_count`, `published_destinations_count`, `products_count`, `published_products_count`, `guide_bookings_count`, and `pending_guide_bookings_count`.
  - Made all 10 KPI cards in `AdminDashboardPage.jsx` clickable `<Link>` cards.
  - Added `Destinations`, `Products`, and `Users` navigation pills to `AdminLayout.jsx`.
  - Added role-gated `/admin*` quick-jump entries to `CommandQuickJump.jsx` (visible only when `hasRole('ADMIN')`).
- **New Backend Modules (`server/src/modules/admin/adminManagement.{service,controller}.js`):**
  - Users & Roles: `GET /api/admin/users/roles`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status` (blocks self-suspension & last-active-ADMIN suspension), `PATCH /api/admin/users/:id/roles` (blocks self-`ADMIN` removal & last-active-ADMIN removal).
  - Destinations CRUD: `GET /api/admin/destinations`, `GET /api/admin/destinations/:id`, `POST /api/admin/destinations`, `PUT /api/admin/destinations/:id`, `PATCH /api/admin/destinations/:id/publish`, `DELETE /api/admin/destinations/:id`.
  - Products & Sellers: `GET /api/admin/products`, `PATCH /api/admin/products/:id/publish`, `DELETE /api/admin/products/:id` (returns `409` when referenced by `order_items`), `GET /api/admin/sellers/list`, `PATCH /api/admin/sellers/:sellerId/active`.
  - Guides Directory & Bookings: `GET /api/admin/guides/directory`, `PATCH /api/admin/guides/:guideId/active`, `GET /api/admin/guides/bookings`.
- **New & Upgraded Frontend Workspaces:**
  - Added `AdminUsersPage.jsx` (`/admin/users`), `AdminDestinationsPage.jsx` (`/admin/destinations`), `AdminProductsPage.jsx` (`/admin/products`), and shared `AdminManagement.css`.
  - Upgraded `AdminSellersPage.jsx` with `useSearchParams` sync, `fetchAdminSellerApplicationById` detail refresh, and two-step shop Active/Suspend toggle.
  - Upgraded `AdminOrdersPage.jsx` to replace raw `Seller ID` text input with a Seller dropdown populated from `GET /api/admin/sellers/list`.
  - Upgraded `AdminGuidesPage.jsx` into a URL-synced 3-tab workspace (`Applications` with detail fetch, `Verified Guides` with Active/Suspend toggle, `Tour Bookings`).
  - Upgraded `AdminCommunityPage.jsx` to wire `GET /api/admin/community/posts/:id` into an inline expandable post inspection panel.
- **Verification:**
  - Added `server/tests/adminManagement.test.js` (4 tests covering `403` RBAC on new routes, `400` self-suspension/self-demotion blocks, destination/product publish toggles, heritage delete route parity, and order lookup validation).
  - `npm --prefix server test`: **90 / 90 passed, 0 failed**.
  - `npm --prefix client run build`: **passed (`built in 1.48s`, 0 errors)**.
