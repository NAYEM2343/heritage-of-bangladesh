# Dhaka Batches 01–06 — Publication Report

**Project:** `C:\MAIN_DRIVE\B\heritage-of-bangladesh`
**Operation:** Coordinated import and publication of all eligible heritage records
**Date:** 2026-12-10

---

## Executive Summary

All eligible heritage records from Dhaka Batches 01–06 have been imported and published. The public website now displays 72 Published heritage records (5 pre-existing archive + 67 batch records). Four held records remain excluded.

| Metric | Value |
|---|---|
| Total records in database | 72 |
| Published records | 72 |
| Draft records | 0 |
| Records imported (Batch05–06) | 19 |
| Records published (all eligible) | 67 |
| Held records (excluded) | 4 |
| Duplicate research_ids | 0 |
| Destination relationships created | 0 |

---

## Phase 1 — Preflight Results

All preflight checks passed before any write operation.

**Database state before import:**
- 53 total records: 48 Draft, 5 Published
- 48 imported batch records (DB IDs 18–65), all Draft
- 5 pre-existing Published archive records (DB IDs 1–5)

**Preview hashes (live DB mode):**
- Batch05: `9b996158d93cd9dd860db3691b2e21c8cf96c967e08f279ff9901f99f83568ad`
- Batch06: `a3dd8449a21805580caca0ff10f47da174ddf0ddc699c9bc22776cdf7614aa2c`

**Zero duplicates detected** in either batch against existing DB records.

---

## Phase 2 — Import Results

Imported 19 eligible records as `Draft` using `importResearchHeritage.js --approve --preview-hash --no-link-destinations`.

### Batch05 — 12 records imported (DB IDs 66–77)

| Research ID | Title | DB ID | District | Category |
|---|---|---|---|---|
| BD-HER-DHA-05-001 | Mangal Shobhajatra on Pahela Baishakh | 66 | Dhaka | culture |
| BD-HER-DHA-05-002 | Rickshaws and Rickshaw Painting in Dhaka | 67 | Dhaka | arts-and-crafts |
| BD-HER-DHA-05-003 | Porabari Chamcham (Traditional Sweet of Tangail) | 68 | Tangail | traditional-food |
| BD-HER-DHA-05-004 | Dhamrai Brassware and Metalcraft Tradition | 69 | Dhaka | arts-and-crafts |
| BD-HER-DHA-05-005 | Madhupur National Park and Sal Forest Ecosystem | 70 | Tangail | geography |
| BD-HER-DHA-05-006 | Star Mosque (Tara Masjid) | 71 | Dhaka | landmarks |
| BD-HER-DHA-05-007 | Curzon Hall, University of Dhaka | 72 | Dhaka | landmarks |
| BD-HER-DHA-05-008 | Central Shaheed Minar | 73 | Dhaka | history |
| BD-HER-DHA-05-009 | Sonarang Twin Temples (Jora Mandir) | 74 | Munshiganj | landmarks |
| BD-HER-DHA-05-010 | Shyamsiddhi Math (Shyamsiddhi Matha) | 75 | Munshiganj | landmarks |
| BD-HER-DHA-05-011 | Bibi Maryam Mosque and Tomb | 76 | Narayanganj | landmarks |
| BD-HER-DHA-05-012 | Murapara Palace (Murapara Zamindar Bari) | 77 | Narayanganj | landmarks |

### Batch06 — 7 records imported (DB IDs 78–84)

| Research ID | Title | DB ID | District | Category |
|---|---|---|---|---|
| BD-HER-DHA-06-001 | Mohera Zamindar Bari | 78 | Tangail | landmarks |
| BD-HER-DHA-06-002 | Bhawal National Park and Sal Forest Ecosystem | 79 | Gazipur | geography |
| BD-HER-DHA-06-003 | Traditional Floating Garden Agriculture (Baira/Dhap) of Gopalganj | 80 | Gopalganj | agriculture |
| BD-HER-DHA-06-004 | Chanda Beel Wetland | 81 | Gopalganj | geography |
| BD-HER-DHA-06-005 | Sholakia Eidgah | 82 | Kishoreganj | culture |
| BD-HER-DHA-06-006 | Austagram Artisanal Cheese | 83 | Kishoreganj | traditional-food |
| BD-HER-DHA-06-007 | Hazari Gur of Jhitka | 84 | Manikganj | traditional-food |

**Import summary:** 19 inserted, 0 skipped, 0 destination links created, 0 errors.

---

## Phase 3 — Publish Results

Published all 67 eligible records via `heritageService.updateRecordStatus(id, 'Published')` — the same function used by the `PATCH /api/heritage/admin/records/:id/status` admin endpoint.

### Published by batch

| Batch | Research IDs | DB IDs | Count |
|---|---|---|---|
| BD-HER-DHA-01 | 01-001 through 01-010 | 18–27 | 10 |
| BD-HER-DHA-02 | 02-001 through 02-013 (excl. held) | 28–37 | 10 |
| BD-HER-DHA-03 | 03-001 through 03-013 | 38–50 | 13 |
| BD-HER-DHA-04 | 04-001 through 04-015 | 51–65 | 15 |
| BD-HER-DHA-05 | 05-001 through 05-012 | 66–77 | 12 |
| BD-HER-DHA-06 | 06-001 through 06-007 | 78–84 | 7 |

**Publish summary:** 67 published, 0 errors.

**Count note:** The task description stated 64 eligible records (Batch02 listed as 7). The actual count is 67 because Batch02 has 10 eligible records (02-001 through 02-006, 02-009, 02-010, 02-012, 02-013), not 7. Three Batch02 records (02-007, 02-008, 02-011) were correctly held and never imported.

---

## Phase 4 — Verification Results

All verification checks passed.

### Database status
| Status | Count |
|---|---|
| Published | 72 |
| Draft | 0 |
| Archived | 0 |

### Held records — correctly excluded (not in database)
| Research ID | Title | Reason |
|---|---|---|
| BD-HER-DHA-02-007 | Qutub Mosque (Kutub Shah Mosque) | Held by approved batch scope filter |
| BD-HER-DHA-02-008 | Jangalbari Fort | Held by approved batch scope filter |
| BD-HER-DHA-02-011 | Khelaram Data Temple | Held by approved batch scope filter |
| BD-HER-DHA-06-008 | Ashrafpur Copperplates Archaeological Locality | HOLD — `verification_status: rejected`, `confidence: low`; conflicting district attribution (Narsingdi vs. Comilla) |

### Original 5 Published records — intact
| DB ID | Title | Status |
|---|---|---|
| 1 | Sixty Dome Mosque (Shat Gambuj Masjid) | Published |
| 2 | Lalbagh Fort | Published |
| 3 | Jamdani Weaving of Sonargaon | Published |
| 4 | Bogura Doi (Traditional Sweet Yogurt) | Published |
| 5 | Lalon Shah Akhra & Baul Tradition | Published |

### Duplicate check
- **0 duplicate research_ids** found across all 72 records.

### Public website visibility
- All 72 Published records are visible via `GET /api/heritage` (public endpoint filters `status = "Published"`)
- Draft records (0) are not publicly visible
- The 4 held records are not in the database and therefore not publicly visible

---

## Final Database Totals

| Metric | Value |
|---|---|
| Total `heritage_records` | 72 |
| Published | 72 |
| Draft | 0 |
| Pre-existing archive (IDs 1–5) | 5 |
| Batch01 records (IDs 18–27) | 10 |
| Batch02 records (IDs 28–37) | 10 |
| Batch03 records (IDs 38–50) | 13 |
| Batch04 records (IDs 51–65) | 15 |
| Batch05 records (IDs 66–77) | 12 |
| Batch06 records (IDs 78–84) | 7 |

---

## Operations Log

| Phase | Action | Result |
|---|---|---|
| Preflight | DB state verification | 53 records (48 Draft, 5 Published) — all checks passed |
| Preflight | Batch06 preview regeneration (live DB mode) | 7 valid, 1 excluded (06-008), 0 duplicates |
| Preflight | Batch05 preview regeneration (live DB mode) | 12 valid, 0 excluded, 0 duplicates |
| Import | Batch05 `--approve --preview-hash --no-link-destinations` | 12 inserted, 0 errors |
| Import | Batch06 `--approve --preview-hash --no-link-destinations` | 7 inserted, 0 errors |
| Publish | `updateRecordStatus(id, 'Published')` for IDs 18–84 | 67 published, 0 errors |
| Verify | DB status counts | 72 Published, 0 Draft |
| Verify | Held records exclusion | 4 held records confirmed absent from DB |
| Verify | Duplicate research_id check | 0 duplicates |
| Verify | Original 5 Published records | All intact |

---

## Safety Confirmations

- ✅ No imports beyond the 19 eligible Batch05–06 records
- ✅ No publishing of the 4 held records (02-007, 02-008, 02-011, 06-008)
- ✅ No records deleted or overwritten
- ✅ No research facts or source URLs modified
- ✅ No credentials or `.env` inspected
- ✅ No destination relationships created
- ✅ No application code modified
