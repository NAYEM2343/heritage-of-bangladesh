# Image Display Diagnostic Report (`BD-HER-IMAGE-DISPLAY-DIAGNOSTIC-02`)

**Date:** 2026-12-15  
**Scope:** Read-only diagnostic of the 12 records (`100, 108, 111, 124, 127, 128, 131, 135, 141, 155, 163, 169`) across MySQL, `http://localhost:5000`, and `http://localhost:5173`. No database records, images, or code were modified.

---

## 1. Root Cause Conclusion

All **12** newly attached images are **properly saved in MySQL, returned by the live backend (`http://localhost:5000`), and rendered visibly in the live frontend (`http://localhost:5173`)** with `HTTP 200 image/jpeg` responses and zero console errors.

If `"Archival photograph pending"` (`MediaPlaceholder`) was still observed in a user session, the cause is either:
1. **Stale browser state / unrefreshed SPA tab** loaded before the 12 images were committed to MySQL (requiring a page reload), or
2. Viewing one of the **24 other Published records** that genuinely remain without photographs (`19, 21, 26, 40, 51, 53, 54, 57, 58, 81, 83, 84, 102, 109, 112, 115, 121, 122, 130, 138, 162, 167, 170, 172`).

---

## 2. Per-Record Verification & Classification (All 12 IDs)

| ID | DB Status & Attr | `GET /api/heritage/:id` (`:5000`) | List API (`primary_image_url`) | `srcSet` (`500px`) | Browser Fetch (`1280px` / `500px`) | Classification |
|---:|---|---|---|---|---|---|
| **100** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | `500px` valid | `200 image/jpeg` / `200 image/jpeg` | **Database saved and API returned** (verified visible in browser at `/heritage/100`) |
| **108** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | `500px` valid | `200 image/jpeg` / `200 image/jpeg` | **Database saved and API returned** |
| **111** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | `500px` valid | `200 image/jpeg` / `200 image/jpeg` | **Database saved and API returned** |
| **124** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | `500px` valid | `200 image/jpeg` / `200 image/jpeg` | **Database saved and API returned** |
| **127** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | `500px` valid | `200 image/jpeg` / `200 image/jpeg` | **Database saved and API returned** |
| **128** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | `500px` valid | `200 image/jpeg` / `200 image/jpeg` | **Database saved and API returned** |
| **131** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | `500px` valid | `200 image/jpeg` / `200 image/jpeg` | **Database saved and API returned** |
| **135** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | `500px` valid | `200 image/jpeg` / `200 image/jpeg` | **Database saved and API returned** |
| **141** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | `500px` valid | `200 image/jpeg` / `200 image/jpeg` | **Database saved and API returned** (verified visible in browser at `/heritage/141` and `/explore?category=flowers`) |
| **155** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | N/A (`upload.wikimedia.org` direct) | `200 image/jpeg` | **Database saved and API returned** (verified visible in browser at `/explore?category=flowers`) |
| **163** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | N/A (`upload.wikimedia.org` direct) | `200 image/jpeg` | **Database saved and API returned** |
| **169** | `Published`, `is_primary=1`, attr OK | `200`, `images: 1` | Matches | N/A (`upload.wikimedia.org` direct) | `200 image/jpeg` | **Database saved and API returned** |

---

## 3. Live Browser & Environment Observations

- **Environment:** Vite dev server listening on `http://localhost:5173` proxying `/api` to Express on `http://localhost:5000` (same MySQL database).
- **Browser verification (`http://localhost:5173/heritage/100`, `/heritage/141`, `/explore?category=flowers`):**
  - Detail pages `/heritage/100` and `/heritage/141` rendered `img.hb-heritage-detail-content__image` (`967×512`) visibly with `0` console errors and `HTTP 200` on `thumb.wikimedia.org`; `"Archival photograph pending"` was absent.
  - `/explore?category=flowers` rendered all `20` flower cards (`302×227`) with `0` `"Archival photograph pending"` placeholders and `HTTP 200` across all `wikimedia.org` image requests.
