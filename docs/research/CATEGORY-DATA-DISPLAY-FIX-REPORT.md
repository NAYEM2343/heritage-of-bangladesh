# Category Data Display Fix Report (`CATEGORY-DATA-DISPLAY-FIX-01`)

**Date:** 2026-12-15  
**Scope:** Implemented all three confirmed fixes from [CATEGORY-DATA-DISPLAY-AUDIT.md](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/docs/research/CATEGORY-DATA-DISPLAY-AUDIT.md) without modifying any heritage records, descriptions, categories, locations, images, attributions, or research sources.

---

## 1. Root Causes & Implementation Details

### Fix 1 — Backend Category Slug Filtering (`GET /api/heritage?category=<slug>`)
- **Root Cause:** `parseListQuery` in `heritage.controller.js` only parsed `category_id` (positive integer) and ignored `category` (slug), causing `GET /api/heritage?category=flowers` to return all `160` records.
- **Files Changed:**
  - [heritage.controller.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/server/src/modules/heritage/heritage.controller.js): Added `category` slug parsing/validation (`<= 80` chars, `/^[a-z0-9-]+$/`, normalized lowercase; invalid syntax returns `HTTP 400`).
  - [heritage.service.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/server/src/modules/heritage/heritage.service.js): Added parameterized `hc.slug = ?` predicate in `buildListFilters` and joined `heritage_categories hc` in `countSql` for both `listPublished` and `listAdminRecords`.
  - **Combined & Unknown Slug Behavior:** When both `category` and `category_id` are supplied, both predicates apply as an intersection (`hr.category_id = ? AND hc.slug = ?`). Unknown slugs execute `hc.slug = ?` and return `HTTP 200` with `data: []` and `pagination.total: 0`.
  - **Tests Added:** [heritageCategoryFilter.test.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/server/tests/heritageCategoryFilter.test.js) (4 tests covering valid slug, unknown slug, malformed slug `400`, and combined `category_id` + `category` + pagination).

### Fix 2 — Complete Home & Discover Data Loading
- **Root Cause:** `useHomeData.js` and `useDiscoverData.js` fetched only a single `limit=100, offset=0` page via `fetchHeritageCatalogPage`. With `160` Published records, `isComplete` evaluated to `false` (`100 !== 160`), hiding all division heritage counts on `RegionsSection` and `DiscoverRegionalHighlights` and omitting records `101`–`160` from `CultureSection`.
- **Files Changed:**
  - [heritageService.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/services/heritageService.js): Added optional `sort` parameter to `fetchAllHeritageRecords` (using `fetchPaginatedHeritage` with `limit=100` across all pages until `offset >= authoritativeTotal`, never assuming total count).
  - [useHomeData.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/useHomeData.js) & [HomePage.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/pages/HomePage.jsx): Switched to `fetchAllHeritageRecords({ sort: 'oldest', signal })`, exposing full `heritage` (`isComplete: true`) to `RegionsSection` and `CultureSection` and a `heritageArchive` slice (`heritageOffset`) to `HeritageArchiveSection` without duplicate API requests.
  - [useDiscoverData.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/discover/useDiscoverData.js): Switched to `fetchAllHeritageRecords({ sort: 'oldest', signal })` with `isComplete: true`.

### Fix 3 — Display Research Sources on Heritage Detail Pages
- **Root Cause:** `GET /api/heritage/:id` returned `attributes_json.sources[]`, but `HeritageDetailContent.jsx` did not read or render it.
- **Files Changed:**
  - [HeritageDetailContent.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/heritage/HeritageDetailContent.jsx): Added defensive `extractResearchSources(record)` (handles object or JSON-string `attributes_json`, validates `http:`/`https:` URLs, omits section cleanly if empty) and rendered a **Research Sources** `<section>` displaying source title (clickable external link with `target="_blank" rel="noopener noreferrer"`), organization, and `supports` note.
  - [HeritageDetailContent.css](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/heritage/HeritageDetailContent.css): Styled `.hb-heritage-detail-content__sources` matching existing hairline-bordered editorial layout and mobile-first wrapping.

---

## 2. Live API Verification Results

Executed against the live Express app & MySQL database (`160` Published, `0` Draft):

| Endpoint | Status | Returned | `pagination.total` |
|---|---:|---:|---:|
| `GET /api/heritage` (default) | 200 | 20 | 160 |
| `GET /api/heritage?category=history` / `?category_id=1` | 200 | 23 / 23 | 23 |
| `GET /api/heritage?category=geography` / `?category_id=2` | 200 | 20 / 20 | 20 |
| `GET /api/heritage?category=agriculture` / `?category_id=3` | 200 | 20 / 20 | 20 |
| `GET /api/heritage?category=fruits` / `?category_id=4` | 200 | 20 / 20 | 20 |
| `GET /api/heritage?category=flowers` / `?category_id=5` | 200 | 20 / 20 | 20 |
| `GET /api/heritage?category=traditional-food` / `?category_id=6` | 200 | 7 / 7 | 7 |
| `GET /api/heritage?category=culture` / `?category_id=7` | 200 | 5 / 5 | 5 |
| `GET /api/heritage?category=folk-music` / `?category_id=8` | 200 | 4 / 4 | 4 |
| `GET /api/heritage?category=arts-and-crafts` / `?category_id=9` | 200 | 7 / 7 | 7 |
| `GET /api/heritage?category=landmarks` / `?category_id=10` | 200 | 34 / 34 | 34 |
| `GET /api/heritage/141` (Shapla, no image) | 200 | 1 | `primary_image_url: null`, `sources: 2` |

---

## 3. Test, Build & Data Integrity Results

- **Backend tests (`npm --prefix server test`):** **82 / 82 passed** across **28 suites** (`0` failed, `0` skipped) in `1.10s`.
- **Frontend production build (`npm run build`):** Passed in `1.01s` (`2900` modules transformed).
- **Database integrity:** Confirmed `160` Published, `0` Draft; zero records modified, deleted, or re-imported.
- **Limitations:** Browser visual rendering of `HomePage`, `DiscoverPage`, and `HeritageDetailPage` against a live running backend server was not executed in a headless browser in this step (verified via API integration, React source inspection, and production Vite build).
