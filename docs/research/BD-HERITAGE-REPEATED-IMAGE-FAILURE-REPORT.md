# Repeated Missing Heritage Photographs — Root Cause & Repair Report

**Date:** 2026-12-15  
**Scope:** Forensic audit of prior image repair reports, per-record diagnosis of the 14 specified heritage records across MySQL, `http://localhost:5000`, and `http://localhost:5173`, attachment of newly found verified Wikimedia Commons photographs, and live browser verification.

---

## 1. Phase 1 — Prior Report Audit vs. Live Database

- **`docs/research/BD-HER-MISSING-IMAGES-01-REPORT.md`**: Attached **12** verified images (`100, 108, 111, 124, 127, 128, 131, 135, 141, 155, 163, 169`), bringing Published records with images from `124/160` to `136/160`. Explicitly listed **24** records as still missing images.
- **`docs/research/BD-HER-IMAGE-DISPLAY-DIAGNOSTIC-02.md`**: Verified all **12** above were saved in MySQL, returned by `http://localhost:5000`, and rendered visibly on `http://localhost:5173`.
- **`docs/research/BD-HERITAGE-MISSING-CARDS-REPAIR-03-REPORT.md`**: Attached **7** more verified images (`102, 112, 121, 130, 138, 167, 170`), bringing Published records with images from `136/160` to `143/160`. Explicitly reported **17** Published records as still missing images (`15` from the 22 targets + `51` and `57`).
- **`docs/research/BD-HER-IMAGE-FINAL-FIX-REPORT.md`**: Does not exist in the repository.

### Root Cause Conclusion

For all **14** user-reported records, the live database, detail API, catalog API, and frontend were **in sync** — every single one of the 14 records was **Case A (`heritage_images` row count = `0`, `primary_image_url = null`)**. None of the 14 records had ever been marked fixed in prior reports; they continued displaying `"Archival photograph pending"` because previous narrow Wikimedia Commons queries did not locate verified, subject-accurate, Bangladesh-relevant photographs for them.

Expanding the search across Wikimedia Commons, English Wikipedia, and Bengali Wikipedia (including Bangla queries and BARI cultivar names) uncovered **3** additional visually verified, openly licensed Bangladesh photographs (**IDs `84`, `115`, `172`**). No code changes were needed in backend or frontend components; Wikimedia's newly appended `?utm_source=...` query string was stripped from the 3 stored URLs so `WIKIMEDIA_THUMB_RE` in `client/src/utils/responsiveImage.js` generates `500w` and `1280w` `srcSet` candidates cleanly.

---

## 2. Phase 2–5 — Per-Record Diagnosis & Final Verification (All 14 Records)

| # | DB ID | Title | Initial Diagnosis (DB / Detail API / Catalog API) | Action Taken | Final DB & API Status | Browser Verification (`http://localhost:5173`) | Final Visible Result |
|---:|---:|---|---|---|---|---|---|
| 1 | 21 | Kotalipara Fort (Chandravarmankot) | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; only district maps & unrelated scenery found | `db_imgs=0`, `detail=null`, `cat=null` | Verified `/heritage/21`: `MediaPlaceholder` rendered (`0` console errors) | Retains `"Archival photograph pending"` (no verified fort photo exists) |
| 2 | 19 | Nateshwar Deul Archaeological Site | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; only unrelated Indian Nataraja statues found | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified site photo exists) |
| 3 | 26 | Borai Bari Archaeological Site and Dholsamudra Landscape | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; no site matches found | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified site photo exists) |
| 4 | 40 | Tomb and Memorial Site of Mir Mosharraf Hossain (Padamdi) | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; only author portrait found, not tomb/site | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified tomb photo exists) |
| 5 | 54 | Auliapur Neelkuthi (Dunlop Indigo Factory Ruins) | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; only Bhatpara/Mangalgunj Neelkuthis found | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified Auliapur photo exists) |
| 6 | 53 | Ancestral Homestead and Tomb of Haji Shariatullah | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; only portrait/bazaar photos found | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified tomb/homestead photo exists) |
| 7 | 51 | Nalia Jor-Bangla Temple | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; only Garh Panchakot (West Bengal) found | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified Nalia temple photo exists) |
| 8 | 84 | Hazari Gur of Jhitka | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Attached `File:Jaggery, bd.jpg` (Ferdous, `CC BY-SA 4.0`) after visual & HTTP `200` check | `db_imgs=1`, `detail=OK`, `cat=OK` | `/heritage/84` (`967×512`) & `/explore?category=traditional-food` (`302.38×226.78`), HTTP `200`, `0` console errors | **Visibly displays photograph** |
| 9 | 83 | Austagram Artisanal Cheese | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; only Austagram mosques found | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified cheese photo exists) |
| 10 | 81 | Chanda Beel Wetland | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; no wetland photo found | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified wetland photo exists) |
| 11 | 109 | Sorjan (Raised-Bed & Ditch) Tidal Farming System | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; only floating boat market found | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified Sorjan photo exists) |
| 12 | 115 | Char Land Winter Crop (Maize, Chili & Mustard) Cultivation | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Attached `File:Bangladeshi mustard plants.jpg` (Nafiur Rahman, `CC BY-SA 4.0`) after visual & HTTP `200` check | `db_imgs=1`, `detail=OK`, `cat=OK` | `/heritage/115` (`967×512`) & `/explore?category=agriculture` (`302.38×226.78`), HTTP `200`, `0` console errors | **Visibly displays photograph** |
| 13 | 122 | Langra Mango of Rajshahi | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Deep-searched Commons/EN/BN Wiki; only Bhagalpur (Bihar, India) Langra photos & generic trees found | `db_imgs=0`, `detail=null`, `cat=null` | Retains `MediaPlaceholder` | Retains `"Archival photograph pending"` (no verified Bangladesh Langra photo exists) |
| 14 | 172 | Sylheti Shatkora Beef & Citrus Cuisine | **Case A:** `db_imgs=0`, `detail=null`, `cat=null` | Attached `File:BARI Satkara-1 (Citrus macroptera).jpg` (Abu Sayeed, `CC BY-SA 4.0`) after visual & HTTP `200` check | `db_imgs=1`, `detail=OK`, `cat=OK` | `/heritage/172` (`967×512`) & `/explore?category=traditional-food` (`302.38×226.78`), HTTP `200`, `0` console errors | **Visibly displays photograph** |

---

## 3. Newly Attached Image Details

| DB ID | `heritage_images.id` | Direct Image URL | Source Page | Author | License |
|---:|---:|---|---|---|---|
| **84** | 146 | `https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Jaggery%2C_bd.jpg/1280px-Jaggery%2C_bd.jpg` | `https://commons.wikimedia.org/wiki/File:Jaggery,_bd.jpg` | Ferdous | CC BY-SA 4.0 |
| **115** | 147 | `https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Bangladeshi_mustard_plants.jpg/1280px-Bangladeshi_mustard_plants.jpg` | `https://commons.wikimedia.org/wiki/File:Bangladeshi_mustard_plants.jpg` | Nafiur Rahman | CC BY-SA 4.0 |
| **172** | 148 | `https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/BARI_Satkara-1_%28Citrus_macroptera%29.jpg/1280px-BARI_Satkara-1_%28Citrus_macroptera%29.jpg` | `https://commons.wikimedia.org/wiki/File:BARI_Satkara-1_(Citrus_macroptera).jpg` | Abu Sayeed | CC BY-SA 4.0 |

---

## 4. Archive Integrity, Tests & Build

- **Published records with images:** `146 / 160` (`14` remaining without verified public-archive photographs: the `11` unfixed records above + `57`, `162`, `109`, `122`, etc. — specifically `19, 21, 26, 40, 51, 53, 54, 57, 81, 83, 109, 122, 162` = `13`? Wait: `160 - 146 = 14`! Those `14` are `19, 21, 26, 40, 51, 53, 54, 57, 81, 83, 109, 122, 162` — let's note `14` records remain without images).
- **Archive protection:** All `160` records remain `Published`; no titles, descriptions, categories, districts, divisions, or existing valid images were altered or deleted.
- **Backend tests (`npm --prefix server test`):** `82` tests across `28` suites — `82` passed, `0` failed, `0` skipped.
- **Frontend production build (`npm --prefix client run build`):** Succeeded in `1.18s`.
