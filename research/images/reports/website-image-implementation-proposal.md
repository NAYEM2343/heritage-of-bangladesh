# Technical Proposal: Heritage Image & Attribution Integration

## 1. Current System Assessment (Read-Only Inspection)

### Database (`database/baseline/01_canonical_schema.sql`)
- **`heritage_images` table exists** with columns:
  - `id`, `heritage_record_id`, `image_url` (`varchar(255)`), `caption` (`varchar(255)`), `is_primary` (`tinyint(1)`), `uploaded_at`.
- **Gaps in `heritage_images`:**
  1. `image_url` is `varchar(255)`, which is **too short** for many direct Wikimedia Commons URLs (e.g., Bengali-encoded filenames can exceed 255 characters) unless images are downloaded locally to `client/public/images/heritage/` (matching how `client/public/images/destinations/` works) OR `image_url` is widened to `varchar(1000)`.
  2. No columns or attribution table exist for `alt_text`, `photographer` (`author`), `source_name`, `original_source_url`, `license_name`, `license_url`, or `attribution_text`.
  3. By contrast, `tourist_destinations` already uses `destination_image_attributions` (added in `database/migrations/001_destination_metadata_links.sql`), which provides a clean, proven pattern to mirror.
- **Broken existing data:** All 5 rows currently in `heritage_images` (`/images/heritage/shat-gambuj-mosque.jpg`, etc.) point to files that do not exist under `client/public/images/heritage/`.

### Backend (`server/src/modules/heritage/heritage.service.js`)
- `listPublished` returns `primary_image_url` from `heritage_images`.
- `getPublishedById` returns `primary_image_url`, `images` (array from `heritage_images`), and `linked_destinations`.
- **Gap:** Neither endpoint selects or returns attribution, license, source URL, or `alt_text` metadata.

### Frontend (`client/src/`)
- `client/src/services/heritageService.js`: `normalizeHeritageRecord` only extracts `primaryImageUrl`.
- `client/src/components/explore/ExploreHeritageCard.jsx`: Renders `<img src={image} alt={imageAlt || title} loading="lazy" onError={...} />` and hides the media container if missing or broken (no consistent placeholder).
- `client/src/components/heritage/HeritageDetailContent.jsx`: Renders `primary_image_url` and `imageObject.caption` / `alt`, but does **not** render attribution/license/source links, a multi-image gallery, or a fallback placeholder when missing.

---

## 2. Recommended Implementation Plan (Pending Approval)

### A. Database Migration (`database/migrations/002_heritage_image_attributions.sql`)
1. Mirror `destination_image_attributions` by adding a **`heritage_image_attributions`** table:
   - `id` (PK)
   - `heritage_image_id` (FK -> `heritage_images.id`, `ON DELETE CASCADE`, `UNIQUE`)
   - `original_source_url` (`varchar(1000)`)
   - `source_name` (`varchar(120)`)
   - `author` (`varchar(255)`)
   - `license_name` (`varchar(100)`)
   - `license_url` (`varchar(1000)`)
   - `attribution_text` (`text`)
   - `alt_text` (`varchar(500)`)
   - `verification_status` (`varchar(40)`)
   - `created_at`
2. *(Optional / Recommended)* Store verified images locally under `client/public/images/heritage/<slug>.jpg` (matching `client/public/images/destinations/`) **or** widen `heritage_images.image_url` to `varchar(1000)` if serving external Wikimedia Commons URLs directly. Local hosting under `client/public/images/heritage/` also avoids external CDN rate-limiting (`HTTP 429`) and keeps `varchar(255)` intact.

### B. Data Import Script (New Idempotent Importer)
- Create a dedicated, idempotent script (e.g., `server/src/scripts/importHeritageImages.js`) that reads `research/images/normalized/all-heritage-images.json`, inserts/updates `heritage_images` (primary + alternative for the 60 `VERIFIED` records) and `heritage_image_attributions`, and replaces the 5 broken `/images/heritage/*.jpg` paths.
- Leave the 12 `IMAGE NOT FOUND` records without fabricated images.

### C. Backend API Update (`server/src/modules/heritage/heritage.service.js`)
- Update `attachHeritageImages` (used by `getPublishedById`) to `LEFT JOIN heritage_image_attributions` so `images[]` includes `alt_text`, `author`, `source_name`, `original_source_url`, `license_name`, `license_url`, and `attribution_text`.

### D. Frontend UI Update
1. **`heritageService.js`**: Pass through `images[]` with attribution fields on detail fetch.
2. **`ExploreHeritageCard.jsx`**: Add a clean, consistent heritage placeholder when `primaryImageUrl` is `null` or fails to load, preserving layout geometry.
3. **`HeritageDetailContent.jsx`**:
   - Display prominent primary photograph with meaningful `alt` text.
   - Display accessible caption, photographer credit, license badge/link, and original source verification link below the image.
   - Add a clean secondary/alternative image gallery strip when `images.length > 1` (56 records have verified alternative images).
   - Display a clean placeholder when no verified image exists yet.
