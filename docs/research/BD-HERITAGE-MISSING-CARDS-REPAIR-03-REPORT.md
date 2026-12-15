# BD-HERITAGE-MISSING-CARDS-REPAIR-03 — Report

**Date:** 2026-12-15
**Scope:** Repair missing photographs for the 22 user-identified Published heritage cards displaying `"Archival photograph pending"`, verify API and live frontend rendering, and report remaining image-less Published records without fabricating or attaching unverified images.

---

## 1. Executive Summary

- **Target records audited:** 22 Published heritage records (`58, 54, 53, 40, 26, 21, 19, 81, 115, 112, 109, 102, 138, 130, 122, 121, 172, 170, 84, 83, 162, 167`)
- **Root cause identified for all 22:** No rows existed in `heritage_images` (not a broken URL, primary-selection, API, or frontend rendering bug).
- **Target records fixed with verified Wikimedia Commons photographs:** **7** (`102, 112, 121, 130, 138, 167, 170`)
- **Target records still missing photographs:** **15** (`19, 21, 26, 40, 53, 54, 58, 81, 83, 84, 109, 115, 122, 162, 172`)
- **Other remaining Published records without images (outside the 22 targets):** **2** (`51` — *Nalia Jor-Bangla Temple*; `57` — *St. Nicholas of Tolentino Church, Nagori*)
- **Total Published records with images:**
  - **Before:** `136 / 160` (`24` missing)
  - **After:** `143 / 160` (`17` missing)
- **Database integrity:** All `160` Published records retained `Published` status; no titles, descriptions, categories, locations, or research sources were modified.

---

## 2. Target 22 Records — Detailed Verification Table

| Heritage Title | DB ID | Previous Image Status | New Image URL | Source Page | Author | License | HTTP Verification | Frontend Visual Verification | Final Result |
|---|---:|---|---|---|---|---|---|---|---|
| Dardaria Fort (Ranir Vita Archaeological Site) | 58 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Auliapur Neelkuthi (Dunlop Indigo Factory Ruins) | 54 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Ancestral Homestead and Tomb of Haji Shariatullah | 53 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Tomb and Memorial Site of Mir Mosharraf Hossain (Padamdi) | 40 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (only portrait found; no tomb/site photo) |
| Borai Bari Archaeological Site and Dholsamudra Landscape | 26 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Kotalipara Fort (Chandravarmankot) | 21 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Nateshwar Deul Archaeological Site | 19 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Chanda Beel Wetland | 81 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Char Land Winter Crop (Maize, Chili & Mustard) Cultivation | 115 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (candidate showed char forest line, not winter crops) |
| Rajshahi Sericulture & Mulberry Silkworm Farming | 112 | No row in `heritage_images` | `https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Rajshahi_silk_fabric%2C_Sopura_Silk_Mills_Ltd_%2801%29.jpg/1280px-Rajshahi_silk_fabric%2C_Sopura_Silk_Mills_Ltd_%2801%29.jpg` | `https://commons.wikimedia.org/wiki/File:Rajshahi_silk_fabric,_Sopura_Silk_Mills_Ltd_(01).jpg` | Moheen Reeyad | CC BY-SA 4.0 | HTTP 200 (`image/jpeg`) | `/heritage/112`: `<img>` visible (`967×512`), HTTP 200, placeholder absent | **Fixed** |
| Sorjan (Raised-Bed & Ditch) Tidal Farming System | 109 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (candidate showed floating boat market, not Sorjan beds) |
| Jhum (Shifting) Cultivation of the Chittagong Hill Tracts | 102 | No row in `heritage_images` | `https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Preparing_land_for_Shifting_Cultivation.jpg/1280px-Preparing_land_for_Shifting_Cultivation.jpg` | `https://commons.wikimedia.org/wiki/File:Preparing_land_for_Shifting_Cultivation.jpg` | Jayedju149 | CC BY-SA 4.0 | HTTP 200 (`image/jpeg`) | `/heritage/102`: `<img>` visible (`967×512`), HTTP 200, placeholder absent | **Fixed** |
| Chalta (Elephant Apple) | 138 | No row in `heritage_images` | `https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Elephant_apple_fruit.jpg/1280px-Elephant_apple_fruit.jpg` | `https://commons.wikimedia.org/wiki/File:Elephant_apple_fruit.jpg` | Melmakko | CC BY-SA 4.0 | HTTP 200 (`image/jpeg`) | `/heritage/138`: `<img>` visible (`967×512`), HTTP 200, placeholder absent | **Fixed** |
| Lotkon (Burmese Grape) of Narsingdi | 130 | No row in `heritage_images` | `https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Baccaurea_ramiflora%2C_Burmese_Grape.jpg/1280px-Baccaurea_ramiflora%2C_Burmese_Grape.jpg` | `https://commons.wikimedia.org/wiki/File:Baccaurea_ramiflora,_Burmese_Grape.jpg` | Phuong Tran | CC BY 2.0 | HTTP 200 (`image/jpeg`) | `/heritage/130`: `<img>` visible (`967×512`), HTTP 200, placeholder absent | **Fixed** |
| Langra Mango of Rajshahi | 122 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (only Bhagalpur, Bihar India photos found) |
| Fazli Mango of Chapainawabganj | 121 | No row in `heritage_images` | `https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Fazli_Mango.jpg/1280px-Fazli_Mango.jpg` | `https://commons.wikimedia.org/wiki/File:Fazli_Mango.jpg` | Fozli.com | CC BY-SA 4.0 | HTTP 200 (`image/jpeg`) | `/heritage/121`: `<img>` visible (`967×512`), HTTP 200, placeholder absent | **Fixed** |
| Sylheti Shatkora Beef & Citrus Cuisine | 172 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Natore Kacha Golla | 170 | No row in `heritage_images` | `https://upload.wikimedia.org/wikipedia/commons/8/81/Natore_er_KachaGolla1_%28One_Kind_of_Sweet%29.JPG` | `https://commons.wikimedia.org/wiki/File:Natore_er_KachaGolla1_(One_Kind_of_Sweet).JPG` | Shmunmun | Public domain | HTTP 200 (`image/jpeg`) | `/heritage/170`: `<img>` visible (`967×512`), HTTP 200, placeholder absent | **Fixed** |
| Hazari Gur of Jhitka | 84 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Austagram Artisanal Cheese | 83 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (no verified Commons match) |
| Bhatiali Boatmen's Song Tradition | 162 | No row in `heritage_images` | — | — | — | — | — | Retains `MediaPlaceholder` | Still missing (candidate showed docked boats, not Bhatiali singing) |
| Shital Pati Weaving of Sylhet | 167 | No row in `heritage_images` | `https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Sheetal_Pati_Sunamganj.jpg/1280px-Sheetal_Pati_Sunamganj.jpg` | `https://commons.wikimedia.org/wiki/File:Sheetal_Pati_Sunamganj.jpg` | Faizul Latif Chowdhury | CC BY-SA 4.0 | HTTP 200 (`image/jpeg`) | `/heritage/167`: `<img>` visible (`967×512`), HTTP 200, placeholder absent | **Fixed** |

---

## 3. Summary of Target 22 Outcomes & Rejection Reasons

- **Fixed (7):** `102, 112, 121, 130, 138, 167, 170`
  - All 7 were verified visually via `500px` previews before attachment, verified via HTTP `HEAD` (`200`, `image/jpeg`), verified in both `GET /api/heritage/:id` and paginated `GET /api/heritage` (`160` total items) with full attribution metadata (`original_source_url`, `source_name`, `author`, `license_name`, `license_url`, `attribution_text`, `alt_text`), and verified on `http://localhost:5173/heritage/<id>` (as well as `/explore` listing cards) with HTTP `200` and zero console errors.
- **Still missing (15):**
  - **No suitable Wikimedia Commons search matches found (10):** `19` (Nateshwar Deul), `21` (Kotalipara Fort), `26` (Borai Bari), `53` (Haji Shariatullah Homestead & Tomb), `54` (Auliapur Neelkuthi), `58` (Dardaria Fort), `81` (Chanda Beel), `83` (Austagram Cheese), `84` (Hazari Gur), `172` (Sylheti Shatkora Beef & Citrus Cuisine).
  - **Candidates rejected after visual/subject/geographic verification (5):**
    - `40` (Tomb and Memorial Site of Mir Mosharraf Hossain): Only a portrait of Mir Mosharraf Hossain was found, not the tomb/memorial site.
    - `109` (Sorjan Tidal Farming System): Candidate depicted a floating boat market (*Noukar Haat*) in Pirojpur rather than Sorjan raised-bed & ditch farming.
    - `115` (Char Land Winter Crop Cultivation): Candidate depicted a char forest line rather than winter crop (maize, chili, mustard) cultivation.
    - `122` (Langra Mango of Rajshahi): Available Commons candidates were photographed in Bhagalpur, Bihar, India rather than Bangladesh.
    - `162` (Bhatiali Boatmen's Song Tradition): Candidate depicted docked boats and a boatman on the Bhairab River in Khulna rather than a Bhatiali singing/performance scene.

---

## 4. Other Remaining Image-Less Published Records

Outside the 22 user-listed records, **2** additional Published records remain without images in `heritage_images`:

| DB ID | Title | Category | District |
|---:|---|---|---|
| 51 | Nalia Jor-Bangla Temple | Landmarks | Rajbari |
| 57 | St. Nicholas of Tolentino Church, Nagori | Landmarks | Gazipur |

Combined with the 15 unfixed target records, **17** of `160` Published records currently retain the `MediaPlaceholder` fallback (`143` Published records have verified images).

---

## 5. Verification, Tests, and Build Results

- **Database check:** `160` Published records total; `143` with `heritage_images` rows (`136` before -> `143` after).
- **API check:** `GET /api/heritage` paginated across all `160` records and `GET /api/heritage/:id` for all 22 targets confirmed `primary_image_url`, `images[]`, and attribution fields for all 7 newly attached records (`102, 112, 121, 130, 138, 167, 170`).
- **Live browser verification (`http://localhost:5173`):**
  - All 7 detail pages (`/heritage/{102,112,121,130,138,167,170}`) rendered visible `<img>` elements (`967×512`), returned HTTP `200`, had `"Archival photograph pending"` absent, and logged zero console errors.
  - `/explore?category=fruits` and `/explore` search for `"Natore Kacha Golla"` rendered card images (`302.38×226.78`) with HTTP `200`.
- **Backend tests (`npm --prefix server test`):** `82` tests across `28` suites — `82` passed, `0` failed, `0` skipped.
- **Frontend production build (`npm --prefix client run build`):** Succeeded in `1.52s` (exit code `0`).
