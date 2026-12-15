# Category Data Display Audit

**Audit Date:** 2026-12-15  
**Scope:** Diagnostic-only audit of database status, public APIs, and frontend category display across all 10 heritage categories (`160` records). No database records, code, or migrations were modified.

---

## 1. Exact Database Counts

- **Publication Status:** `160 Published`, `0 Draft` (IDs `85`–`172` are all `Published`).

| ID | Category | Slug | Published | Draft |
|---:|---|---|---:|---:|
| 1 | History | `history` | 23 | 0 |
| 2 | Geography | `geography` | 20 | 0 |
| 3 | Agriculture | `agriculture` | 20 | 0 |
| 4 | Fruits | `fruits` | 20 | 0 |
| 5 | Flowers | `flowers` | 20 | 0 |
| 6 | Traditional Food | `traditional-food` | 7 | 0 |
| 7 | Culture | `culture` | 5 | 0 |
| 8 | Folk Music | `folk-music` | 4 | 0 |
| 9 | Arts & Crafts | `arts-and-crafts` | 7 | 0 |
| 10 | Landmarks | `landmarks` | 34 | 0 |
| **Total** | — | — | **160** | **0** |

---

## 2. Exact Public API Response Counts

| Endpoint / Query | HTTP Status | Returned Count | `pagination.total` | Notes |
|---|---:|---:|---:|---|
| `GET /api/heritage/categories` | 200 | 10 categories | — | Returns accurate `published_count` per category |
| `GET /api/heritage` (default) | 200 | 20 | 160 | Default `limit=20, offset=0` |
| `GET /api/heritage?limit=200` | **400** | — | — | Hard cap `limit <= 100` in `heritage.controller.js` |
| `GET /api/heritage?category_id=<1..10>&limit=50` | 200 | Exact match (`23, 20, 20, 20, 20, 7, 5, 4, 7, 34`) | Exact match | Works when numeric `category_id` is passed |
| `GET /api/heritage?category=<slug>&limit=50` | 200 | **50 (unfiltered!)** | **160 (unfiltered!)** | **BUG:** `category` slug param is ignored |
| `GET /api/heritage?q=Sundarbans` | 200 | 2 | 2 | Search works |
| `GET /api/divisions` | 200 | 8 | — | Works |
| `GET /api/districts` | 200 | 64 | — | Works |
| `GET /api/heritage/:id` (e.g. `85`, `100`, `141`) | 200 | 1 record | — | Returns `title`, `summary`, `details`, `district_name`, `division_name`, `primary_image_url`, `images[]`, `attributes_json` |

---

## 3. Exact Frontend Display Counts & Behavior

| Page / Component | How It Fetches | Visible / Computed Counts | Issue Observed |
|---|---|---|---|
| **ExplorePage** (`/explore?category=<slug>`) | `fetchAllHeritageRecords()` (`limit=100`, pages 1–2 = `160` records) | Displays **all 160** records and filters client-side (`Flowers: 20`, `Fruits: 20`, `Agriculture: 20`, `Geography: 20`, `Traditional Food: 7`, `Culture: 5`, `Folk Music: 4`, `Arts & Crafts: 7`) | Works after 2 sequential pages, but does not filter server-side (`?category_id=`), and `ExploreHeritageCard` only renders card summary/image/location |
| **HomePage** (`useHomeData.js`) | `fetchHeritageCatalogPage({ limit: 100, offset: 0, sort: 'oldest' })` | Sees only **100 / 160** records (`isComplete: false`) | **BROKEN:** Because `100 !== 160`, `isComplete` is `false`: `RegionsSection` hides **all** division heritage counts, and `CultureSection` misses records `161`–`172` |
| **DiscoverPage** (`useDiscoverData.js`) | `fetchHeritageCatalogPage({ limit: 100, offset: 0, sort: 'oldest' })` | Sees only **100 / 160** records (`isComplete: false`) | **BROKEN:** `DiscoverRegionalHighlights` hides **all** division heritage counts (`heritage.isComplete === false`) |
| **HeritageDetailPage** (`HeritageDetailContent.jsx`) | `fetchPublicHeritageRecordById(id)` | Displays `title`, `summary`, `details`, `category`, `location`, `primary_image_url` + `ImageAttribution` (or `MediaPlaceholder`) | **MISSING:** Does **not** render `record.attributes_json.sources` (citations & source links stored in MySQL are never shown on the detail page) |

---

## 4. Root Causes Summary

1. **Pre-publication state (now resolved):** Records `85`–`172` were initially `Draft`; they are now `Published` (`160` total `Published`).
2. **100-record single-page truncation on Home & Discover (`client/src/components/home/useHomeData.js`, `client/src/components/discover/useDiscoverData.js`):** Both hooks call `fetchHeritageCatalogPage({ limit: 100, offset: 0 })` and gate division counts on `isComplete` (`records.length === total`). With `160` published records, `isComplete` is always `false`, hiding division heritage counts and omitting records beyond index `100` from `CultureSection` and `HeritageArchiveSection` initial slice.
3. **Missing `category` slug support in backend (`server/src/modules/heritage/heritage.controller.js`, `heritage.service.js`):** `parseListQuery` only parses `category_id` (integer) and silently ignores `category` (slug), so `GET /api/heritage?category=flowers` returns all `160` records instead of `20`.
4. **Research `sources` not rendered (`client/src/components/heritage/HeritageDetailContent.jsx`):** `attributes_json.sources[]` is returned by `GET /api/heritage/:id` but `HeritageDetailContent.jsx` never reads or displays it.
5. **No dedicated category routes:** `/categories/:slug` does not exist; all category links (`CultureSection.jsx`, `DiscoverHeritageCategories.jsx`) route to `/explore?category=<slug>`.

---

## 5. Required Fixes (with File Paths)

1. **Support `category` slug (or resolve slug → `category_id`) on `GET /api/heritage`:**
   - `server/src/modules/heritage/heritage.controller.js` (`parseListQuery` — accept `category` slug string)
   - `server/src/modules/heritage/heritage.service.js` (`buildListWhere` — filter by `hc.slug = ?`)
2. **Fix `100`-record truncation on Home & Discover:**
   - `client/src/components/home/useHomeData.js` and `client/src/components/discover/useDiscoverData.js` — either use `fetchAllHeritageRecords()` or have `GET /api/divisions` return `heritage_count` directly from MySQL (matching `GET /api/districts` which already returns `heritage_count`) so division counts do not depend on fetching every heritage record.
3. **Render `attributes_json.sources` on Heritage Detail pages:**
   - `client/src/components/heritage/HeritageDetailContent.jsx` — render a Sources / References section from `record.attributes_json?.sources` showing `title`, `organization`, clickable `url`, and `supports`.
