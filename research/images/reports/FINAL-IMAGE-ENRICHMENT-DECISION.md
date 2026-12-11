# FINAL CONSOLIDATED AUDIT — HERITAGE OF BANGLADESH IMAGE ENRICHMENT

**Project:** Heritage of Bangladesh — The Living Monograph  
**Date:** 2026-12-10  
**Mode:** Read-Only Consolidated Verification & Implementation Recommendation  

---

## 1. Reconciled Database State & 53-vs-72 Discrepancy

### Environment Inspected
- **Database:** `heritage_of_bangladesh` on MySQL host `THE_NAYEMSHEIKH:3306` (`NODE_ENV`: unset / local development environment).
- **Correspondence:** `research/images/inventory/master-heritage-inventory.json` (72 records) matches the live `heritage_records` table 1:1.
- **Destination Links:** `destination_heritage_links` still has **17** rows (latest `created_at`: `2026-12-10T06:38:33.000Z`).

### Reconciled `heritage_records` Totals (Grouped by Batch & Status)

| Batch | `Published` | `Draft` | Total in DB | Excluded / Held (Not in DB) |
|---|---:|---:|---:|---:|
| `ORIGINAL` (IDs 1–5) | 5 | 0 | 5 | 0 |
| `BD-HER-DHA-01` (IDs 18–27) | 10 | 0 | 10 | 0 |
| `BD-HER-DHA-02` (IDs 28–37) | 10 | 0 | 10 | 3 (`007`, `008`, `011`) |
| `BD-HER-DHA-03` (IDs 38–50) | 13 | 0 | 13 | 0 |
| `BD-HER-DHA-04` (IDs 51–65) | 15 | 0 | 15 | 0 |
| `BD-HER-DHA-05` (IDs 66–77) | 12 | 0 | 12 | 0 |
| `BD-HER-DHA-06` (IDs 78–84) | 7 | 0 | 7 | 1 (`008`) |
| **Total** | **72** | **0** | **72** | **4** |

### Explanation of the 53-vs-72 Discrepancy & Publication-Status Changes
1. **Previously verified baseline (53 records = 5 `Published` + 48 `Draft`):** Covered `ORIGINAL` (5) + Batches 01–04 (10 + 10 + 13 + 15 = 48).
2. **Subsequent Batch 05 & Batch 06 imports (+19 records):**
   - **Batch 05 (IDs 66–77, 12 records):** Inserted at `2026-12-10T13:22:19.000Z` (`created_by = 12`).
   - **Batch 06 (IDs 78–84, 7 records):** Inserted at `2026-12-10T13:22:27.000Z` (`created_by = 12`).
   - Note: `53 + 12 + 7 = 72`. Neither Batch 05 nor Batch 06 added rows to `destination_heritage_links` (count remains 17).
3. **Bulk status change to `Published`:**
   - All **67** imported records across Batches 01–06 (IDs 18–84) share the exact same `updated_at` timestamp: **`2026-12-10T13:25:19.000Z`**, whereas `ORIGINAL` (IDs 1–5) remained untouched at `2026-12-01T15:08:34.000Z`.
   - This confirms a bulk update occurred at `2026-12-10T13:25:19.000Z` changing all 67 `Draft` records (48 from Batches 01–04 + 19 from Batches 05–06) to `Published`.
4. **Authorization / Audit Evidence:**
   - The `activity_logs` table is **empty** (`0` rows).
   - **Who authorized** the Batch 05/06 imports or the `13:25:19Z` bulk `Published` status change is **UNKNOWN** from database audit logs.

### Exact Records & IDs for Batch 05 and Batch 06 (All `Published`, `created_by = 12`, `updated_at = 2026-12-10T13:25:19.000Z`)

- **Batch 05 (`BD-HER-DHA-05`, `created_at = 2026-12-10T13:22:19.000Z`):**
  - `66` (`BD-HER-DHA-05-001`) Mangal Shobhajatra on Pahela Baishakh
  - `67` (`BD-HER-DHA-05-002`) Rickshaws and Rickshaw Painting in Dhaka
  - `68` (`BD-HER-DHA-05-003`) Porabari Chamcham (Traditional Sweet of Tangail)
  - `69` (`BD-HER-DHA-05-004`) Dhamrai Brassware and Metalcraft Tradition
  - `70` (`BD-HER-DHA-05-005`) Madhupur National Park and Sal Forest Ecosystem
  - `71` (`BD-HER-DHA-05-006`) Star Mosque (Tara Masjid)
  - `72` (`BD-HER-DHA-05-007`) Curzon Hall, University of Dhaka
  - `73` (`BD-HER-DHA-05-008`) Central Shaheed Minar
  - `74` (`BD-HER-DHA-05-009`) Sonarang Twin Temples (Jora Mandir)
  - `75` (`BD-HER-DHA-05-010`) Shyamsiddhi Math (Shyamsiddhi Matha)
  - `76` (`BD-HER-DHA-05-011`) Bibi Maryam Mosque and Tomb
  - `77` (`BD-HER-DHA-05-012`) Murapara Palace (Murapara Zamindar Bari)
- **Batch 06 (`BD-HER-DHA-06`, `created_at = 2026-12-10T13:22:27.000Z`):**
  - `78` (`BD-HER-DHA-06-001`) Mohera Zamindar Bari
  - `79` (`BD-HER-DHA-06-002`) Bhawal National Park and Sal Forest Ecosystem
  - `80` (`BD-HER-DHA-06-003`) Traditional Floating Garden Agriculture (Baira/Dhap) of Gopalganj
  - `81` (`BD-HER-DHA-06-004`) Chanda Beel Wetland
  - `82` (`BD-HER-DHA-06-005`) Sholakia Eidgah
  - `83` (`BD-HER-DHA-06-006`) Austagram Artisanal Cheese
  - `84` (`BD-HER-DHA-06-007`) Hazari Gur of Jhitka

---

## 2. Image Research Verification Summary (`research/images/`)

- **Total heritage subjects covered:** **72** (`Published` records in DB).
- **A. Direct Image URL Accessible:** **60** primary + **56** alternative `upload.wikimedia.org` URLs returned `HTTP 200` with `Content-Type: image/jpeg`.
  - **Verification Method Caveat:** Checks were **HTTP `HEAD` requests only**; full image binary download and pixel rendering were **not** performed.
- **B. Correct Subject Visually Confirmed:** **0** independently visually confirmed by inspecting rendered pixels. Subject relevance was **inferred from Wikimedia Commons `File:` titles, `ImageDescription`, `Categories`, and `extmetadata`** (plus 13 matching `destination_image_attributions` entries; ID 3 Jamdani was replaced with a direct loom photograph). Visual spot-checking is recommended before publishing.
- **C. License & Attribution Verified:** **60** primary + **56** alternative records have complete Wikimedia Commons `descriptionurl`, photographer (`Artist`), license (`CC BY-SA 4.0`, `CC BY-SA 3.0`, `CC BY 4.0`, `CC BY 3.0`, `CC BY 2.5`, `CC BY 2.0`, `CC0`, `Public domain`), license URL, and attribution text.
- **Overall Classification:** **60** records are **URL + Source + License Verified (Visual Subject Confirmation Pending)**; **12** records are **`IMAGE NOT FOUND`**.

### Remaining Missing-Image Subjects (12 Records — `IMAGE NOT FOUND`)
- `19` (`BD-HER-DHA-01-002`) Nateshwar Deul Archaeological Site — Munshiganj
- `21` (`BD-HER-DHA-01-004`) Kotalipara Fort (Chandravarmankot) — Gopalganj
- `26` (`BD-HER-DHA-01-009`) Borai Bari Archaeological Site and Dholsamudra Landscape — Gazipur
- `40` (`BD-HER-DHA-03-003`) Tomb and Memorial Site of Mir Mosharraf Hossain (Padamdi) — Rajbari
- `51` (`BD-HER-DHA-04-001`) Nalia Jor-Bangla Temple — Rajbari
- `53` (`BD-HER-DHA-04-003`) Ancestral Homestead and Tomb of Haji Shariatullah — Madaripur
- `54` (`BD-HER-DHA-04-004`) Auliapur Neelkuthi (Dunlop Indigo Factory Ruins) — Madaripur
- `57` (`BD-HER-DHA-04-007`) St. Nicholas of Tolentino Church, Nagori — Gazipur
- `58` (`BD-HER-DHA-04-008`) Dardaria Fort (Ranir Vita Archaeological Site) — Gazipur
- `81` (`BD-HER-DHA-06-004`) Chanda Beel Wetland — Gopalganj
- `83` (`BD-HER-DHA-06-006`) Austagram Artisanal Cheese — Kishoreganj
- `84` (`BD-HER-DHA-06-007`) Hazari Gur of Jhitka — Manikganj

---

## 3. Existing Website Image Support & Limitations

- **`heritage_images` schema (`database/baseline/01_canonical_schema.sql`):** Has `id`, `heritage_record_id`, `image_url` (`varchar(255)`), `caption` (`varchar(255)`), `is_primary`, `uploaded_at`.
- **Broken existing paths:** All 5 rows in `heritage_images` (`/images/heritage/shat-gambuj-mosque.jpg`, etc., for IDs 1–5) point to non-existent files (`client/public/images/heritage/` does not exist).
- **Attribution support:** **Not supported** on `heritage_images` (no `author`, `license_name`, `license_url`, `original_source_url`, `attribution_text`, or `alt_text`). By contrast, `destination_image_attributions` (`database/migrations/001_destination_metadata_links.sql`) already implements this exact pattern for destinations.
- **Frontend rendering:**
  - `ExploreHeritageCard.jsx` renders `primaryImageUrl` with `alt={imageAlt || title}`, `loading="lazy"`, and hides the media slot on missing/failed images (no placeholder).
  - `HeritageDetailContent.jsx` renders `primary_image_url` and `caption`/`alt`, but does **not** render credits, licenses, source links, galleries, or a missing-image placeholder.
- **URL length limitation:** `heritage_images.image_url` is `varchar(255)`, which truncates long percent-encoded Wikimedia Commons URLs if stored externally.
- **Local hosting reuse:** **Yes** — `client/public/images/destinations/` already serves local `.jpg` files (`/images/destinations/<slug>.jpg`) with attribution stored in MySQL. Reusing this pattern for `client/public/images/heritage/<slug>.jpg` fits `varchar(255)` without altering `heritage_images.image_url`.

---

## 4. Recommended Implementation Plan

### Local Hosting vs. External Wikimedia URLs

| Dimension | Local Hosting (`/images/heritage/<slug>.jpg`) **(Recommended)** | External Wikimedia URLs (`upload.wikimedia.org`) |
|---|---|---|
| **Reliability** | High; zero third-party `429` rate limits (observed during our HTTP checks) or upstream URL changes | Vulnerable to Wikimedia `429` throttling, hotlink blocks, or file renames |
| **Schema Impact** | Fits existing `heritage_images.image_url varchar(255)` | Requires `ALTER TABLE heritage_images MODIFY image_url VARCHAR(1000)` |
| **Licensing** | Fully compliant when `heritage_image_attributions` stores author, license, license URL, and source page | Same attribution requirements apply |
| **Storage & Maintenance** | ~60–116 JPEGs (resized/optimized web variants ~100–300 KB each ≈ 15–35 MB in `client/public/images/heritage/`); consistent with `destinations/` | Zero local disk usage, but requires external link monitoring |

**Recommendation:** Use **local hosting under `client/public/images/heritage/`** paired with a single small attribution table (**`heritage_image_attributions`**) mirroring `destination_image_attributions`.

### Smallest Required Migration (`database/migrations/002_heritage_image_attributions.sql`)
- Create `heritage_image_attributions` (`id`, `heritage_image_id` FK -> `heritage_images.id` `ON DELETE CASCADE` `UNIQUE`, `original_source_url`, `source_name`, `author`, `license_name`, `license_url`, `attribution_text`, `alt_text`, `created_at`).
- No changes to `heritage_records`, `heritage_images`, `destination_images`, or `destination_heritage_links`.

### Exact Files & Database Objects to Modify (Upon Approval)
1. **New DB Migration:** `database/migrations/002_heritage_image_attributions.sql`
2. **New Assets:** `client/public/images/heritage/*.jpg` (for verified records, replacing the 5 broken paths)
3. **New Idempotent Importer:** `server/src/scripts/importHeritageImages.js` (populates `heritage_images` + `heritage_image_attributions` for verified records only; leaves the 12 `IMAGE NOT FOUND` records empty)
4. **Backend Service:** `server/src/modules/heritage/heritage.service.js` (`attachHeritageImages` `LEFT JOIN heritage_image_attributions`)
5. **Frontend Service & Components:**
   - `client/src/services/heritageService.js` (normalize `images[]` with attribution fields)
   - `client/src/components/explore/ExploreHeritageCard.jsx` (+ `.css` for clean missing-image placeholder)
   - `client/src/components/heritage/HeritageDetailContent.jsx` (+ `.css` for credits, license/source link, placeholder, and optional multi-image gallery)

---

## 5. Risks & Approval Requirements

- **Visual Subject Confirmation Risk:** All 60 primary + 56 alternative images were matched via Wikimedia Commons metadata and `HEAD` checks, not pixel-inspected. **Action:** Visually spot-check the 60 primary images (especially IDs 50 and 59 which are PID dignitary photos) before downloading/importing.
- **Database Governance Risk:** Because `activity_logs` is empty and Batches 05–06 were unexpectedly imported and all 67 Draft records published at `2026-12-10T13:25:19.000Z`, confirm whether all 72 records should remain `Published` before running any image import.
- **Approval Required:** Explicit user approval is required before running any migration, downloading image files, importing `heritage_images` rows, or editing backend/frontend code.
