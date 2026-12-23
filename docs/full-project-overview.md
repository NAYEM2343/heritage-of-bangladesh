# Full Project Information & Audit — Heritage of Bangladesh

> Read-only technical audit of the `heritage-of-bangladesh` repository conducted on 2026-12-23. No source code, stylesheets, package files, environment files, or SQL migrations were modified.

---

## 1. Snapshot & Git Status

- **Active branch:** `project_overview_documentation_audit`
- **Working tree status (`git status --short`):** Clean (no untracked or modified files prior to creating this report).
- **Last 10 commits (`git log -n 10 --oneline`):**
  1. `cdcdb4a` merge: integrate dark theme, motion primitives, hero slideshow, and scroll rail into main
  2. `cf5a723` feat(home): full-bleed category hero slideshow and compact scroll rail
  3. `68c0931` chore(client): remove confirmed-unused empty stub files
  4. `3fd47e3` style(phase4): replace hardcoded status colors with semantic dark-safe tokens
  5. `2b68d0b` style(phase3): replace hardcoded status colors with semantic dark-safe tokens
  6. `5977495` feat(explore): migrate Explore/common CSS to data-theme dark mode and sync q/division/sort URL params
  7. `386591f` feat(home): cinematic slideshow hero, marquee, bento divisions, carousels, and 5 unique counters
  8. `afd253f` feat(ui): Phase 1 theme foundation, header, drawer, footer, and motion primitives
  9. `086904a` feat: wire profile editing, visited districts tracker, and admin heritage CRUD
  10. `fe3a085` fix: resolve audit bugs, harden auth/uploads, add lookup seeder and CI schema setup

### Stack Versions (`package.json`, `client/package.json`, `server/package.json`, runtime)

| Layer | Package / Runtime | Version |
| --- | --- | --- |
| Runtime | Node.js / npm | `v26.13.1` / `11.20.0` |
| Client | `react` / `react-dom` | `^19.3.1` |
| Client | `react-router` | `^8.5.3` |
| Client | `motion` | `^14.14.0` |
| Client | `lucide-react` | `^1.85.0` |
| Client | `vite` / `@vitejs/plugin-react` | `^8.4.0` / `^6.3.0` |
| Server | `express` | `^5.3.0` |
| Server | `mysql2` | `^3.26.0` |
| Server | `helmet` | `^9.0.0` |
| Server | `cors` | `^2.8.6` |
| Server | `express-rate-limit` | `^8.7.5` |
| Server | `jsonwebtoken` | `^9.0.3` |
| Server | `bcryptjs` | `^3.0.3` |
| Server | `multer` | `^2.5.0` |
| Server | `dotenv` | `^18.0.10` |
| Server (dev) | `nodemon` | `^3.1.14` |

### Root `package.json` Scripts
- `dev:client`, `dev:server`, `build`, `test`, `db:migrate`, `seed:lookups`, `seed:categories`, `seed:heritage`, `seed:heritage:dhaka`, `seed:admin`.

### Layout Shells & Core Client Architecture
- `client/src/App.jsx`: Wraps `<RouterProvider router={router} />` in `<AuthProvider>`.
- `client/src/routes/routeConfig.jsx`: Uses `createBrowserRouter`, `<LazyMotion features={loadMotionFeatures}>` (`domMax`), `<MotionConfig reducedMotion="user">`, and `<ScrollRestoration />`. Most pages are lazy-loaded via `React.lazy` + `Suspense` (`HomePage` and `NotFoundPage` are eagerly imported).
- `client/src/components/layout/MainLayout.jsx`: Renders `PageMeta`, `EditorialProgressBar`, `SiteHeader`, `<main id="main-content">` (with home-only `.hb-home-aurora` backdrop paused offscreen via `useOffscreenPause`), `PageTransition` (keyed by `location.pathname`), and `SiteFooter`.
- `client/src/components/layout/AdminLayout.jsx`: Renders `PageMeta` (`noIndex`), `EditorialProgressBar`, dark sticky admin header with `layoutId="hb-admin-nav-pill"` active indicator, `ThemeToggle`, logout, exit to `/`, and `<AnimatePresence mode="wait" initial={false}><PageTransition key={location.pathname}>`.
- `client/src/components/layout/SiteHeader.jsx`: Primary nav links + `More` dropdown + `Ctrl K`/`⌘K` trigger for `CommandQuickJump` + `ThemeToggle` + auth links + `MobileNavDrawer` trigger.
- `client/src/components/layout/MobileNavDrawer.jsx`: Full-screen drawer with focus trap, Escape-to-close, body scroll locking, swipe-right drag-to-close, `ThemeToggle`, and auth/logout actions.

---

## 2. Frontend Routes, Pages & Feature Status

All routes defined in `client/src/routes/routeConfig.jsx`:

| Route Path | Component File | Auth / Role Guard | Connected APIs / Services | Status (Working / Partial / Stub / Issue) |
| --- | --- | --- | --- | --- |
| `/` | `client/src/pages/HomePage.jsx` | Public | `useHomeData` (`heritageService`, `tourismService`, districts/divisions) | Working |
| `/explore` | `client/src/pages/ExplorePage.jsx` | Public | `heritageService.js` | Working |
| `/heritage/:id` | `client/src/pages/HeritageDetailPage.jsx` | Public | `heritageService.js` | Working |
| `/discover` | `<Navigate to="/" replace />` | Public | None (redirect) | Working (Redirect) |
| `/discover/:divisionSlug` | `client/src/pages/DivisionDetailPage.jsx` | Public | Static/route data | Partial (no direct service import in page) |
| `/destinations` | `client/src/pages/DestinationsPage.jsx` | Public | `useDestinationsData`, `heritageService.js` | Working |
| `/destinations/:slug` | `client/src/pages/DestinationDetailPage.jsx` | Public | `tourismService.js` | Working |
| `/guides` | `client/src/pages/GuidesPage.jsx` | Public | `guideService.js`, `sellerService.js`, `productService.js` | Working |
| `/guides/apply` | `client/src/pages/GuideApplicationPage.jsx` | Authenticated | `guideService.js`, `sellerService.js`, `productService.js` | Working |
| `/guides/me` | `client/src/pages/GuideProfilePage.jsx` | Role: `GUIDE` | `guideService.js`, `sellerService.js` | Working |
| `/guides/:id` | `client/src/pages/GuideDetailPage.jsx` | Public | `guideService.js`, `productService.js` | Working |
| `/marketplace` | `client/src/pages/MarketplacePage.jsx` | Public | `productService.js`, `cartService.js`, `sellerService.js` | Working |
| `/marketplace/sell` | `client/src/pages/SellerApplicationPage.jsx` | Authenticated | `sellerService.js` | Working |
| `/marketplace/seller` | `client/src/pages/SellerDashboardPage.jsx` | Role: `SELLER` | `sellerService.js`, `productService.js` | Working |
| `/marketplace/seller/products/new` | `client/src/pages/SellerProductFormPage.jsx` | Role: `SELLER` | `productService.js`, `sellerService.js` | Working |
| `/marketplace/seller/products/:id/edit` | `client/src/pages/SellerProductFormPage.jsx` | Role: `SELLER` | `productService.js`, `sellerService.js` | Working |
| `/marketplace/seller/orders` | `client/src/pages/SellerOrdersPage.jsx` | Role: `SELLER` | `sellerService.js`, `orderService.js`, `productService.js` | Working |
| `/marketplace/seller/orders/:id` | `client/src/pages/SellerOrderDetailPage.jsx` | Role: `SELLER` | `sellerService.js`, `orderService.js`, `productService.js` | Working |
| `/marketplace/:productSlug` | `client/src/pages/ProductDetailPage.jsx` | Public | `productService.js`, `cartService.js`, `sellerService.js` | Working |
| `/community` | `client/src/pages/CommunityPage.jsx` | Public | `communityService.js`, `sellerService.js`, `orderService.js` | Working |
| `/community/members/:id` | `client/src/pages/MemberProfilePage.jsx` | Public | `communityService.js`, `productService.js`, `orderService.js` | Working |
| `/community/:id` | `client/src/pages/CommunityPostDetailPage.jsx` | Public | `communityService.js`, `sellerService.js`, `productService.js`, `orderService.js` | Working |
| `/login` | `client/src/pages/LoginPage.jsx` | Public | `AuthContext` -> `authService.js` | Working |
| `/register` | `client/src/pages/RegisterPage.jsx` | Public | `AuthContext` -> `authService.js` | Working |
| `/profile` | `client/src/pages/ProfilePage.jsx` | Authenticated | `userService.js`, `heritageService.js`, `AuthContext` | **Issue** (infinite `useEffect` loop — see Section 5) |
| `/profile/visited` | `client/src/pages/VisitedDistrictsPage.jsx` | Authenticated | `visitedService.js`, `heritageService.js`, `AuthContext` | Working |
| `/cart` | `client/src/pages/CartPage.jsx` | Authenticated | `cartService.js`, `productService.js` | Working |
| `/checkout` | `client/src/pages/CheckoutPage.jsx` | Authenticated | `cartService.js`, `orderService.js`, `sellerService.js`, `productService.js` | Working |
| `/orders` | `client/src/pages/OrdersPage.jsx` | Authenticated | `orderService.js`, `productService.js` | Working |
| `/orders/:id` | `client/src/pages/OrderDetailPage.jsx` | Authenticated | `orderService.js`, `productService.js` | Working |
| `/admin` | `client/src/pages/AdminDashboardPage.jsx` | Role: `ADMIN` | `adminService.js` | Working |
| `/admin/heritage` | `client/src/pages/AdminHeritagePage.jsx` | Role: `ADMIN` | `adminService.js`, `heritageService.js` | Working |
| `/admin/sellers` | `client/src/pages/AdminSellersPage.jsx` | Role: `ADMIN` | `adminService.js` | Working |
| `/admin/orders` | `client/src/pages/AdminOrdersPage.jsx` | Role: `ADMIN` | `adminService.js`, `orderService.js`, `productService.js` | Working |
| `/admin/orders/:id` | `client/src/pages/AdminOrderDetailPage.jsx` | Role: `ADMIN` | `adminService.js`, `orderService.js`, `productService.js` | Working |
| `/admin/guides` | `client/src/pages/AdminGuidesPage.jsx` | Role: `ADMIN` | `adminService.js`, `productService.js`, `orderService.js` | Working |
| `/admin/community` | `client/src/pages/AdminCommunityPage.jsx` | Role: `ADMIN` | `adminService.js`, `orderService.js` | Working |
| `*` / `/admin/*` | `client/src/pages/NotFoundPage.jsx` | Public / `ADMIN` | None | Working |

### Client Services (`client/src/services/`)
`api.js`, `adminService.js`, `authService.js`, `cartService.js`, `communityService.js`, `guideService.js`, `heritageService.js`, `orderService.js`, `productService.js`, `sellerService.js`, `tourismService.js`, `userService.js`, `visitedService.js` (13 files total).

### Client Component Folders (`client/src/components/`)
Active folders: `admin/`, `common/`, `destinations/`, `discover/`, `explore/`, `heritage/`, `home/`, `layout/`, `motion/`, `tourism/`, `ui/`, `visited/`.
Empty placeholder folders (`.gitkeep` only): `community/`, `dashboard/`, `heritage/.gitkeep`, `map/`, `marketplace/`, `tourism/.gitkeep`.

---

## 3. Backend API Endpoints & Security Summary

All API modules mounted in `server/src/app.js`:

| Module | Base Path | Endpoints Count | Auth & Role Guards | Wired in Frontend? |
| --- | --- | --- | --- | --- |
| Health / Root | `/` & `/api/health/db` | 2 | Public | Health check only |
| Auth (`auth.routes.js`) | `/api/auth` | 5 | Public (`csrf-token`, `register`, `login`, `logout` with CSRF + rate limiters); `authenticateToken` (`/me`) | Yes (`authService.js`, `api.js`) |
| Users (`user.routes.js`) | `/api/users` | 3 | `authenticateToken` (plus upload + magic-byte validation on `/profile/avatar`) | Yes (`userService.js`) |
| Heritage (`heritage.routes.js`) | `/api/heritage` | 9 | Public (categories, list, detail); `ADMIN` (create, update, delete, admin/records, status) | Yes (`heritageService.js`, `adminService.js`) |
| Divisions & Districts (`district.routes.js`) | `/api/divisions`, `/api/districts` | 4 | Public | Yes (`heritageService.js`, `sellerService.js`) |
| Visited (`visited.routes.js`) | `/api/visited` | 3 | `authenticateToken` (`router.use`) | Yes (`visitedService.js`) |
| Destinations (`destination.routes.js`) | `/api/destinations` | 4 | Public | Yes (`tourismService.js`) |
| Guides (`guide.routes.js`) | `/api/guides` | 6 | Public (list, detail); `authenticateToken` (apply, `/me/application`); `GUIDE` + `requireVerifiedGuide` (`/me/profile`) | Yes (`guideService.js`) |
| Products (`product.routes.js`) | `/api/products` | 4 | Public | Yes (`productService.js`) |
| Sellers (`seller.routes.js`) | `/api/sellers` | 14 | `authenticateToken` (apply, `/me/application`); `SELLER` + `requireApprovedSeller` (products, images, orders) | Yes (`sellerService.js`) |
| Cart (`cart.routes.js`) | `/api/cart` | 5 | `authenticateToken` (`router.use`) | Yes (`cartService.js`) |
| Orders (`order.routes.js`) | `/api/orders` | 4 | `authenticateToken` (`router.use`) | Yes (`orderService.js`) |
| Community (`post.routes.js` + inline in `app.js`) | `/api/community/posts`, `/api/community/authors/:id`, `/api/community/reports` | 13 | Public (list, comments, author profile; `optionalAuthenticateToken` on `GET /:id`); `authenticateToken` (CRUD, comments, likes, reports) | Yes (`communityService.js`) |
| Admin (`admin.routes.js`) | `/api/admin` | 20 | `authenticateToken` + `authorizeRoles('ADMIN')` (`router.use`) | Yes (`adminService.js`) |

**Unmounted backend modules (not registered in `server/src/app.js`):**
- `server/src/modules/payments/` (`payment.routes.js` is empty, `mockGateway.js`, `payment.service.js`).
- `server/src/modules/tourism/trip.routes.js` (empty) and `booking.service.js`.
- `server/src/modules/search/` (`.gitkeep` only).

### Security Controls Summary
- **CSRF (`server/src/middleware/csrf.middleware.js`):** Signed double-submit CSRF token (`nonce.signature` using HMAC-SHA256 with `CSRF_SECRET` or domain-separated key derived from `JWT_SECRET`, compared via `crypto.timingSafeEqual`). `protectCookieMutations` is mounted on `/api` for all cookie-authenticated mutations; `/api/auth/{login,register,logout}` run rate limiters first then `verifyCsrfToken`.
- **Cookie & Bearer Auth (`server/src/middleware/auth.middleware.js`, `server/src/utils/cookies.js`):** Accepts either `Authorization: Bearer <token>` or `hb_auth_token` HttpOnly cookie. Cookies use `httpOnly: true`, `secure: NODE_ENV === 'production'`, `sameSite: 'lax'`, `maxAge: 24h`. On every protected request, `authService.getUserAuthState(decoded.id)` checks live DB account status (`ACTIVE`) and roles.
- **Upload Validation (`server/src/middleware/upload.middleware.js`):** Multer disk storage with 5 MB max file size, randomized hex filenames, strict MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/gif`), and post-upload `verifyUploadedImages` magic-byte header verification that deletes mismatched files.
- **Rate Limiting (`server/src/middleware/rateLimit.middleware.js`):** `express-rate-limit` (`draft-8` standard headers) on login (`10 / 15 min`, configurable via `AUTH_LOGIN_RATE_LIMIT_MAX`) and registration (`5 / 60 min`, configurable via `AUTH_REGISTER_RATE_LIMIT_MAX`).
- **Headers & CORS (`server/src/app.js`, `server/src/config/env.js`):** `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })`, `x-powered-by` disabled, explicit CORS origin allowlist (wildcard `*` rejected; defaults to localhost Vite origins in dev and denies cross-origin in production if unset).

### Backend Scripts (`server/src/scripts/`)
- `runMigrations.js`, `seedAdmin.js`, `seedCoreLookups.js`, `seedDemoHeritage.js`, `seedProductCategories.js`, `importDestinations.js`, `importResearchHeritage.js`, `importVerifiedImages.js`, and `research-ingest/{extract,report,validate}.js`.

---

## 4. Database Tables, Seeders & Media Inventory

### Schema Tables (`database/baseline/01_canonical_schema.sql` — 47 tables)
- **Geography & Core Lookups:** `divisions`, `districts`, `geographical_locations`, `destination_categories`, `heritage_categories`, `product_categories`, `payment_methods`, `roles`.
- **Users & Auth:** `users`, `user_roles`, `user_profiles`, `user_addresses`, `notifications`, `activity_logs`, `visited_districts`, `favorite_destinations`.
- **Heritage:** `heritage_records`, `heritage_images`.
- **Tourism & Guides:** `tourist_destinations`, `destination_images`, `guides`, `guide_availability`, `guide_bookings`, `guide_expertise`, `guide_verification`, `travel_itineraries`, `itinerary_items`, `travel_journals`.
- **Marketplace & Payments:** `sellers`, `seller_verification`, `products`, `product_images`, `shopping_carts`, `cart_items`, `orders`, `order_items`, `shipping_addresses`, `payments`, `payment_transactions`, `refunds`.
- **Community & Moderation:** `community_posts`, `post_comments`, `post_districts`, `post_images`, `post_likes`, `reports`, `reviews`.

### Database Migrations (`database/migrations/`)
- `001_destination_metadata_links.sql`
- `002_heritage_image_attributions.sql`
- `.gitkeep`

### Available Seed / Migration Scripts (`server/package.json`)
- `db:migrate` -> `node src/scripts/runMigrations.js`
- `seed:admin` -> `node src/scripts/seedAdmin.js`
- `seed:lookups` -> `node src/scripts/seedCoreLookups.js`
- `seed:heritage` -> `node src/scripts/seedDemoHeritage.js`
- `seed:heritage:dhaka` -> `node src/scripts/importResearchHeritage.js --batch BD-HER-DHA-01 --file ../database/seed/heritage_dhaka_part01.json`
- `seed:categories` -> `node src/scripts/seedProductCategories.js`

### Live MySQL Row Counts
- **DB not reachable (no `server/.env` file present in this worktree).**
- Checked target tables: `users`, `heritage_records`, `tourist_destinations`, `guides`, `guide_bookings`, `sellers`, `products`, `orders`, `community_posts`.

### GeoJSON & Media Assets (`client/public/`)
- **GeoJSON (`client/public/geo/`):**
  - `bangladesh-districts.geojson`
  - `district-mapping.json`
- **Images (`client/public/images/`):**
  - `destinations/`: **189 files**
  - `heritage/`: **60 files**
  - `images/` (root): **1 file**
  - **Total:** **250 files**

---

## 5. Motion, Theme & Stability Audit (Including Shaking Check)

### Motion & Interactive UI Component Inventory
- **`HomeScrollRail`** (`client/src/components/home/HomeScrollRail.jsx`): Fixed bottom/floating section indicator tracking 8 section IDs on `scroll` and `resize`. Uses `AnimatePresence` menu dropdown and `smooth` scroll (respects `useReducedMotion`).
- **`EditorialProgressBar`** (`client/src/components/motion/EditorialProgressBar.jsx`): Uses `useScroll()` + `useSpring()` (`scaleX`) in both `MainLayout` and `AdminLayout`. Returns `null` when `prefersReducedMotion` is true.
- **`PageTransition`** (`client/src/components/ui/PageTransition.jsx`): Subtle `y: 8 -> 0` entrance and `y: 0 -> -6` exit transition. Note: `AdminLayout` wraps it in `<AnimatePresence mode="wait" initial={false}>`, whereas `MainLayout` does **not** wrap `<PageTransition>` in `AnimatePresence` (so exit animations never play on public routes).
- **`CommandQuickJump`** (`client/src/components/motion/CommandQuickJump.jsx`): Keyboard shortcut (`Ctrl+K` / `⌘K`) command palette searching 6 routes plus archive query handoff to `/explore?q=...`.
- **`ArchivalSpotlightCard`** (`client/src/components/motion/ArchivalSpotlightCard.jsx`): Uses `whileInView` with `viewport={{ once: true, amount: 0.12 }}` and CSS custom property pointer tracking (`--hb-spot-x`, `--hb-spot-y`).
- **`Reveal`** (`client/src/components/ui/Reveal.jsx`): Uses `whileInView` with `viewport={{ once: true, amount: 0.15 }}` (`y: 14 -> 0`).
- **`AmbientCursor`**: **Not present in the repository** (0 references across `client/src/`).
- **`DestinationsDistrictMap`**: Exists at `client/src/components/destinations/DestinationsDistrictMap.jsx`.

### Root Causes of Shaking / Re-render Loops / CSS Issues
1. **CONFIRMED INFINITE `useEffect` LOOP — `client/src/pages/ProfilePage.jsx:120-158` + `client/src/context/AuthContext.jsx:117-124`:**
   - `ProfilePage`'s `loadData` (`useCallback`, line 145) depends on `[user, updateUser, hydrateForm]`.
   - Inside `loadData`, line 134 calls `updateUser(profileData)`.
   - `AuthContext.updateUser` (line 120) always returns a new object reference (`{ ...(prev || {}), ...updates }`), which changes `user`.
   - That recreates `loadData`, triggering `useEffect([loadData])` (lines 149–158) cleanup (`controller.abort(); initialLoadRef.current = false;` — resetting its own guard!) and re-invoking `loadData()` continuously.
   - Effect: repeated `/api/users/profile` + district fetches, loading/ready state flickering, and layout thrashing on `/profile`.
2. **Missing `scrollbar-gutter: stable`:**
   - No `scrollbar-gutter` rule exists anywhere in `client/src/**/*.css` (`typography.css`, `tokens.css`, `theme.css`). Pages transitioning between short and tall content (or opening modals/drawers that lock `body.style.overflow = 'hidden'`) can exhibit horizontal layout shift when the vertical scrollbar appears/disappears.
3. **Scroll-linked transform / `overflow-x: clip`:**
   - `theme.css:111` applies `overflow-x: clip` to `.hb-home-aurora` (and 5 destination CSS files apply `overflow-x: clip`), which is good and avoids breaking `position: sticky`, though `html`/`body` themselves do not declare `overflow-x: clip`.
   - `.hb-home-aurora__backdrop::before` (`theme.css:133-134`) runs an infinite 20s `hb-aurora-drift` transform animation with `will-change: transform`, properly paused offscreen by `useOffscreenPause` and disabled under `prefers-reduced-motion`.
4. **No `whileInView` oscillation risk:**
   - Both `whileInView` usages (`Reveal.jsx:21`, `ArchivalSpotlightCard.jsx:44`) specify `viewport={{ once: true, ... }}`, so they will not repeatedly flicker in and out on scroll boundary jitter.

---

## 6. Build, Test & Free-Tier Deployment Readiness

### Verification Command Results
- **`npm --prefix server test`:** **FAILED** (`TEST_EXIT=1`, 0/8 test files ran). Root cause: `server/node_modules` is not installed in this fresh worktree (`MODULE_NOT_FOUND` for `jsonwebtoken` and `express`).
- **`npm --prefix client run build`:** **FAILED** (`BUILD_EXIT=1`). Root cause: `client/node_modules` is not installed in this fresh worktree (`'vite' is not recognized as an internal or external command`).
- *(Per strict read-only constraints, `npm install` was not executed.)*

### Environment & Deployment Checklist

| Check | Status | Notes |
| --- | --- | --- |
| `DB_SSL` / `DB_SSL_REJECT_UNAUTHORIZED` (TiDB Cloud) | **Ready** | Implemented in `server/src/config/db.js:19-23`. |
| `TRUST_PROXY` (Render / reverse proxy) | **Ready** | Safely parsed (1–5 hops, presets, or false) in `server/src/config/env.js:160-184` and applied in `server/src/app.js:14-17`. |
| `CORS_ORIGIN` allowlist | **Ready** | Implemented in `server/src/config/env.js:92-114`; rejects wildcard `*`, denies cross-origin in production if unset. |
| `server/.env.example` completeness | **Present & Complete** | Documents `NODE_ENV`, `PORT`, `TRUST_PROXY`, `DB_*`, `DB_SSL*`, `JWT_SECRET`, `CSRF_SECRET`, `CORS_ORIGIN`, `AUTH_*_RATE_LIMIT_MAX`, `ADMIN_*`, `SEED_DRY_RUN`. |
| `client/.env.example` completeness | **Present** | States no custom `VITE_*` vars are required; relies on Vite dev proxy for `/api` and `/uploads`. |
| `server/.env` & `client/.env` presence | **Missing in worktree** | Expected for a clean git worktree (gitignored). No secrets printed or exposed. |
| `client/vercel.json` (Vercel SPA + API proxy) | **Missing** | `client/vercel.json` does not exist. Because `client/src/services/api.js` uses relative `/api/...` paths and `server/src/utils/cookies.js` sets `sameSite: 'lax'`, deploying client on Vercel and server on Render requires `client/vercel.json` with `/api/*` and `/uploads/*` rewrites to Render plus SPA fallback to `/index.html`. |

---

## 7. Remaining Bugs, Unused Files & Recommended Next Steps

1. **[P0 — Bug] Fix infinite `useEffect` loop in `ProfilePage.jsx`:** Remove `user` from `loadData`'s dependency array (use a ref or functional state update) and stop resetting `initialLoadRef.current = false` inside the cleanup on lines 154–157.
2. **[P0 — Deployment] Add `client/vercel.json`:** Configure SPA fallback (`/(.*)` -> `/index.html`) and same-origin proxy rewrites for `/api/*` and `/uploads/*` to your Render backend URL so HttpOnly `sameSite: 'lax'` auth and CSRF cookies work in production.
3. **[P1 — Verification] Install dependencies and run full test/build suite in a writable environment:** Execute `npm --prefix server install && npm --prefix server test` and `npm --prefix client install && npm --prefix client run build` (and verify with local MySQL `.env` to capture live row counts).
4. **[P1 — UX/Stability] Add `scrollbar-gutter: stable;` to `html` in `typography.css` or `theme.css`:** Eliminates horizontal layout shift when opening `MobileNavDrawer`/`CommandQuickJump` or navigating between short and tall pages.
5. **[P2 — Cleanup] Remove or wire unused pages and empty modules:**
   - Unrouted client pages: `client/src/pages/AdminPreviewPage.jsx`, `client/src/pages/DiscoverPage.jsx` (note `/discover` redirects to `/`).
   - Empty/unmounted server modules: `server/src/modules/payments/` (`payment.routes.js` empty), `server/src/modules/tourism/trip.routes.js` (empty), `server/src/modules/search/.gitkeep`.
   - Empty client component placeholders (`.gitkeep`): `community/`, `dashboard/`, `map/`, `marketplace/`.
6. **[P2 — Motion polish] Wrap `MainLayout`'s `<PageTransition>` in `<AnimatePresence mode="wait" initial={false}>`** (matching `AdminLayout.jsx`) if exit transitions are desired on public routes.
7. **[P3 — Persistent Uploads] Plan external object storage (e.g., S3/Cloudinary/R2)** for Render deployments, since `server/src/uploads/` on Render's free tier is ephemeral.
