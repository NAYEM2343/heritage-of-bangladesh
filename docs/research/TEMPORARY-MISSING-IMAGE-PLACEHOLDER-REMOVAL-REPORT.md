# Temporary Missing-Photograph Placeholder Removal Report

**Date:** 2026-12-15  
**Scope:** Temporary frontend presentation update to hide `"Archival photograph pending"` / `"Photo pending"` placeholders and empty image containers when a record has no valid image, while preserving all database records, image rows, attributions, and image-loading infrastructure for future photography additions.

---

## 1. Files Changed & Components Updated

| File | Change Made | Preserved Infrastructure |
|---|---|---|
| [ExploreHeritageCard.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/explore/ExploreHeritageCard.jsx) | Removed `MediaPlaceholder` import and fallback; `.hb-explore-heritage-card__media` is now rendered only when `showImage` (`Boolean(image) && !imageFailed`) is true, allowing `.hb-explore-heritage-card__body` to fill the card cleanly on Explore and Category pages. | Kept `getResponsiveImageProps`, `loading="lazy"`, `onError` failure state, and valid image rendering intact. |
| [HeritageDetailContent.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/heritage/HeritageDetailContent.jsx) | Removed `MediaPlaceholder` import and fallback `div.hb-heritage-detail-content__figure`; when `showImage` is false, the image figure is omitted (`null`) so detail pages render title, summary, narrative details, facts, and Research Sources without an empty box. | Kept `figure`, `getResponsiveImageProps`, `ImageAttribution`, and `onError` fallback intact. |
| [DestinationsIndexView.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/destinations/DestinationsIndexView.jsx) | Removed `MediaPlaceholder` import and fallback; `.dest-index__thumb-link` is now rendered only when `hasImage` is true. | Kept responsive thumbnail rendering and `onError` handling intact. |
| [DestinationDetailContent.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/tourism/DestinationDetailContent.jsx) | Removed `MediaPlaceholder` import and fallback `div.hb-dest-detail-content__figure`; omitted when no valid `leadImage` exists. | Kept `figure`, gallery, `getResponsiveImageProps`, and `ImageAttribution` intact. |

### Components Already Clean (No Changes Needed)
- **Home Page (`HeritageArchiveSection.jsx`, `DestinationsSection.jsx`):** Already hid `.hb-archive-sec__lead-media` and card media containers when `primaryImageUrl` was missing or failed.
- **Division Pages (`DivisionHeritageSection.jsx`):** Already hid `.hb-division-heritage__media` when `primaryImageUrl` was missing or failed.
- **Discover Page (`DiscoverRegionalHighlights.jsx`):** No image placeholder rendering.
- **Preserved Placeholder Component (`MediaPlaceholder.jsx`, `MediaPlaceholder.css`):** Retained in `client/src/components/common/` (unmounted from public views) so it can be restored if needed later.

---

## 2. Data Protection Confirmation

- **0** heritage records deleted or modified.
- **0** `heritage_images` or `heritage_image_attributions` rows deleted or modified.
- **0** publication statuses altered (`160` Published records intact).
- **0** database migrations or schema changes executed.

---

## 3. Verification Results

- **Frontend source scan (`Select-String` across `client/src`):**
  - `MediaPlaceholder` and `"Archival photograph pending"` / `"Photo pending"` now appear **only** inside the unmounted `client/src/components/common/MediaPlaceholder.jsx` definition; **0** active usages remain in any page or card component.
- **Live browser verification (`http://localhost:5173`):**
  - **`/explore?category=history`:** Rendered `23` History cards (`16` with HTTP `200` photographs at `302.38×226.78`, `7` text-only cards including *Kotalipara Fort (Chandravarmankot)* and *Nateshwar Deul Archaeological Site* with `0` `.hb-explore-heritage-card__media` containers, `0` broken `<img>` elements, and `0` `"Archival photograph pending"` occurrences).
  - **`/heritage/21` (*Kotalipara Fort*):** `0` `.hb-heritage-detail-content__figure` containers, `0` `<img>` elements in `<main>`, `"Archival photograph pending"` absent, and all narrative/facts/Research Sources rendered cleanly.
  - **`/heritage/172` (*Sylheti Shatkora Beef & Citrus Cuisine*):** Photograph (`967×512`) and `ImageAttribution` rendered visibly with HTTP `200`.
  - **Console errors:** `0` across all tested routes.
- **Frontend production build (`npm --prefix client run build`):** Succeeded (`2898` modules transformed, exit code `0`).
- **Backend tests (`npm --prefix server test`):** `82` passed, `0` failed, `0` skipped across `28` suites (exit code `0`).
