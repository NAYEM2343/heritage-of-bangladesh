# Homepage Redesign & Navigation Simplification Report

**Date:** 2026-12-15  
**Scope:** Simplified site-wide navigation (removing the separate Discover page and duplicate `8 Divisions Atlas` button), and redesigned `HomePage.jsx` into a unified 8-section editorial national heritage experience (A–H) backed by live MySQL/Express APIs.

---

## 1. Navigation & Route Simplification

- **Removed duplicate links & buttons:**
  - Removed `{ id: 'discover', label: 'Discover', to: '/discover' }` from `PRIMARY_NAVIGATION_LINKS` in [homepageData.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/data/homepageData.js), eliminating `Discover` from the desktop header, mobile drawer, and footer.
  - Removed the duplicate `"8 Divisions Atlas"` status button from [SiteHeader.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/layout/SiteHeader.jsx).
  - Updated the division-error fallback link in [SiteFooter.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/layout/SiteFooter.jsx) to `/explore` (`Browse Archive`).
  - Updated all `"Back to Discover"` / `"Return to Discover"` links in [DivisionDetailPage.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/pages/DivisionDetailPage.jsx) to `/#divisions` (`Back to Divisions`).
  - Removed the `'/discover'` entry from [routeMeta.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/utils/routeMeta.js).
- **Route handling ([routeConfig.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/routes/routeConfig.jsx)):**
  - Replaced `{ path: 'discover', element: withLazy(DiscoverPage) }` with `<Navigate to="/" replace />` so bookmarked `/discover` URLs redirect cleanly to the homepage, while `/discover/:divisionSlug` (`DivisionDetailPage`) remains active for all 8 division detail pages.

---

## 2. Homepage Sections Implemented (A–H)

Assembled in order in [HomePage.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/pages/HomePage.jsx) using live data from [useHomeData.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/useHomeData.js) (which paginates through all `160` published heritage records, `8` divisions, `10` categories, and destinations):

| Order | Section | Component(s) | Key Features |
|---|---|---|---|
| **A** | **Hero Section** | [HeroSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HeroSection.jsx), [HeroSection.css](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HeroSection.css) | Title *"Heritage of Bangladesh"*, subtitle *"The Living Monograph"*, editorial intro, `#hero-heritage-search` form submitting to `/explore?q=...`, Primary CTA (*Explore the Heritage* -> `/explore`), Secondary CTA (*Explore by Division* -> `#divisions`), live scope counters, and verified hero photograph. |
| **B** | **Explore Bangladesh by Division** | [RegionsSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/RegionsSection.jsx), [RegionsSection.css](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/RegionsSection.css) | Responsive 8-division grid (`#divisions`) showing representative verified images, district counts, and live published record counts (`Dhaka: 79`, `Sylhet: 18`, `Rajshahi: 15`, `Khulna: 14`, `Chattogram: 12`, `Barishal: 9`, `Mymensingh: 7`, `Rangpur: 6`), linking to `/discover/:divisionSlug`. |
| **C** | **Explore by Category** | [HomeCategoriesSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeCategoriesSection.jsx), [HomeCategoriesSection.css](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeCategoriesSection.css) | Responsive grid of all `10` categories (`History: 23`, `Geography: 20`, `Agriculture: 20`, `Fruits: 20`, `Flowers: 20`, `Landmarks: 34`, `Traditional Food: 7`, `Arts & Crafts: 7`, `Culture: 5`, `Folk Music: 4`) linking to `/explore?category=<slug>`. |
| **D** | **Featured Heritage** | [HomeFeaturedSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeFeaturedSection.jsx), [HomeCardsSection.css](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeCardsSection.css) | `6` curated records across distinct categories with real photographs, category, title, summary, and location, linking to `/heritage/:id` with zero missing-image placeholders. |
| **E** | **Recently Added** | [HomeRecentlyAddedSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeRecentlyAddedSection.jsx), [HomeCardsSection.css](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeCardsSection.css) | `6` newest published records (`IDs 172–167`), excluding Featured IDs to avoid duplicates, with clean missing-image hiding. |
| **F** | **Heritage Search** | [HomeSearchSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeSearchSection.jsx), [HomeSearchSection.css](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeSearchSection.css) | Live client-side instant filter across all published records (`#home-archive-search`) with direct `/heritage/:id` links and full-archive `/explore?q=...` submission. |
| **G** | **National Heritage Statistics** | [HomeStatsSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeStatsSection.jsx), [HomeStatsSection.css](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeStatsSection.css) | Live database metrics on Sundarbans Deep surface: `160` Published Heritage Records, `8` Divisions Represented, `10` Categories Represented, `146` Records with Photographs (fixed `.hb-home-stats__title` contrast to warm ivory `#f8f5ee`). |
| **H** | **Editorial Introduction** | [HomeEditorialSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeEditorialSection.jsx), [HomeEditorialSection.css](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HomeEditorialSection.css) | Editorial overview of the 64-district national monograph with links to `/explore` and `/destinations`. |

---

## 3. Verification Results

- **Live browser (`http://localhost:5173`) — Desktop (`1280×800`) & Mobile (`390×844`):**
  - Confirmed zero `Discover` links and zero `"8 Divisions Atlas"` buttons in header, mobile drawer, and footer.
  - Confirmed `/discover` redirects cleanly to `/`.
  - Confirmed all `8` division cards, `10` category cards, `6` Featured cards, `6` Recently Added cards, live search (`"Sundarbans"` -> 2 matches), Hero search (`"Shatkora"` -> `/explore?q=Shatkora`), division navigation (`/discover/sylhet`), and category navigation (`/explore?category=fruits`) work with `0` console errors and `0` broken images.
  - Confirmed `0` horizontal overflow on mobile (`390×844`).
- **Backend tests (`npm --prefix server test`):** Passed (`server_exit=0`).
- **Frontend production build (`npm --prefix client run build`):** Passed (`1.26s`, `client_exit=0`).
