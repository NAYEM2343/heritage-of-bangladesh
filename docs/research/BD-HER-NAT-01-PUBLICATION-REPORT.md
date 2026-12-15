# Publication Report — Batch `BD-HER-NAT-01`

**Publication Date:** 2026-12-15  
**Target Range:** `heritage_records.id` `85`–`172` inclusive (`88` records)  
**Workflow Used:** `heritageService.updateRecordStatus(id, 'Published')` (existing admin status-update service function; modified only `status` and `updated_at`)

---

## 1. Pre-Publication Confirmation

- **Targeted Draft records (`85`–`172`):** `88` confirmed `Draft`
- **Existing Published records (`< 85` or `> 172`):** `72` confirmed `Published` (untouched)
- **Readiness Gate:** [BD-HER-NAT-01-FINAL-PUBLICATION-READINESS.md](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/docs/research/BD-HER-NAT-01-FINAL-PUBLICATION-READINESS.md) confirmed all `88` records approved for publication.

---

## 2. Publication Execution Summary

- **Records Published:** **88**
- **Failed Updates:** **0**
- **Remaining Drafts in `85`–`172`:** **0**
- **Published IDs:**
  `85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172`

---

## 3. Post-Publication Database Counts

| Category | Published (Before) | Newly Published | Published (After) | Draft (After) | Priority Target (20) |
|---|---:|---:|---:|---:|---|
| **Flowers** | 0 | 20 | **20** | 0 | Met |
| **Fruits** | 0 | 20 | **20** | 0 | Met |
| **Agriculture** | 1 | 19 | **20** | 0 | Met |
| **Geography** | 3 | 17 | **20** | 0 | Met |
| Folk Music | 1 | 3 | **4** | 0 | — |
| Culture | 2 | 3 | **5** | 0 | — |
| Arts & Crafts | 4 | 3 | **7** | 0 | — |
| Traditional Food | 4 | 3 | **7** | 0 | — |
| History | 23 | 0 | **23** | 0 | Met |
| Landmarks | 34 | 0 | **34** | 0 | Met |
| **Total** | **72** | **88** | **160** | **0** | — |

---

## 4. Public API & Image Fallback Verification

- **`GET /api/heritage`:** Returned `HTTP 200` with `pagination.total: 160`.
- **`GET /api/heritage/85` (image-backed record):** Returned `HTTP 200` with `primary_image_url: https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Karamjal_Point-SUNDARBAn.jpg/1280px-Karamjal_Point-SUNDARBAn.jpg` and full attribution metadata.
- **`GET /api/heritage/100` (missing-image fallback record):** Returned `HTTP 200` with `primary_image_url: null`, triggering the frontend `MediaPlaceholder` fallback cleanly.

---

## 5. Errors

- **None (0 errors).**
