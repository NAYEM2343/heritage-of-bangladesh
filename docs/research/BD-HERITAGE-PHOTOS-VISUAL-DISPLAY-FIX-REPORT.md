# BD-HERITAGE-PHOTOS-VISUAL-DISPLAY-FIX-REPORT

**Date:** 2026-12-15  
**Scope:** End-to-end live browser inspection of all **22** repaired heritage records (`84, 100, 102, 108, 111, 112, 115, 121, 124, 127, 128, 130, 131, 135, 138, 141, 155, 163, 167, 169, 170, 172`) across the Home page, all 7 Explore category pages, and all 22 heritage detail pages on `http://localhost:5173`.

---

## 1. Root Cause & Pipeline Findings

1. **All 22 repaired photographs ARE visibly rendered in the live application** (`http://localhost:5173` backed by `http://localhost:5000` and MySQL):
   - Every one of the 22 `heritage_images` rows (`is_primary = 1`) and `heritage_image_attributions` rows is present in MySQL.
   - Both `GET /api/heritage/:id` and paginated `GET /api/heritage` return the exact `primary_image_url`.
   - `getResponsiveImageProps()` in `client/src/utils/responsiveImage.js` generates valid `500w` / `1280w` `srcSet` candidates for all `18` `thumb.wikimedia.org` records (and passes through the `4` direct `upload.wikimedia.org` URLs for IDs `155, 163, 169, 170`).
   - All `22` records render visibly in the live browser with HTTP `200`, non-zero bounding boxes (`302×227` on Explore category cards and `967×512` / `967×487` on detail pages), zero console errors, and zero image load failures.
2. **Why no change may have been visible in an open user tab:**
   - An open browser tab / SPA state loaded prior to database updates (or browser cache) requires a hard refresh (`Ctrl+Shift+R`) to fetch the updated `/api/heritage` payloads, **or**
   - Viewing any of the **14** remaining unfixed records (`19, 21, 26, 40, 51, 53, 54, 57, 58, 81, 83, 109, 122, 162`), which have `primary_image_url: null` and now cleanly hide their image container without displaying `"Archival photograph pending"`.
3. **Code changes:** None required in this pass; the temporary placeholder-removal update (`ExploreHeritageCard.jsx`, `HeritageDetailContent.jsx`, `DestinationsIndexView.jsx`, `DestinationDetailContent.jsx`) and `responsiveImage.js` are already working cleanly.

---

## 2. Live Browser Visual Verification — All 22 Repaired Records

| ID | Category Page | Card (`302×227`) | Detail Page (`/heritage/:id`) | Detail Box (`W×H`) | Console / Image Errors |
|---:|---|---|---|---|---|
| 84 | `/explore?category=traditional-food` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 100 | `/explore?category=geography` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 102 | `/explore?category=agriculture` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 108 | `/explore?category=agriculture` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 111 | `/explore?category=agriculture` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 112 | `/explore?category=agriculture` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 115 | `/explore?category=agriculture` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 121 | `/explore?category=fruits` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 124 | `/explore?category=fruits` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 127 | `/explore?category=fruits` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 128 | `/explore?category=fruits` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 130 | `/explore?category=fruits` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 131 | `/explore?category=fruits` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 135 | `/explore?category=fruits` | Visible, HTTP `200` | Visible, HTTP `200` | `967×487` | `0` |
| 138 | `/explore?category=fruits` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 141 | `/explore?category=flowers` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 155 | `/explore?category=flowers` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 163 | `/explore?category=folk-music` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 167 | `/explore?category=arts-and-crafts` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 169 | `/explore?category=arts-and-crafts` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 170 | `/explore?category=traditional-food` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |
| 172 | `/explore?category=traditional-food` | Visible, HTTP `200` | Visible, HTTP `200` | `967×512` | `0` |

- **Home page (`http://localhost:5173/`):** `10` images rendered visibly (`0` hidden/zero-box, `0` failed image requests).
- **Still-missing records (14):** Cleanly omit the image container (`0` placeholder text, `0` broken image icons), verified visually on `ID 109` (Agriculture) and `ID 83` (Traditional Food).

---

## 3. Tests & Build Results

- **Backend tests (`npm --prefix server test`):** Passed (`server_exit=0`).
- **Frontend production build (`npm --prefix client run build`):** Passed (`1.10s`, `client_exit=0`).
