# Batch 06 (`BD-HER-DHA-06`) Remediation Report

**Source file:** `research/raw/BD-HER-DHA-06/part-01.md`
**Audit reference:** `docs/research/BD-HER-DHA-06-quality-audit.md`
**No JSON objects modified. No import/preview executed. No database writes.**

---

## 1. How `needs_review` and `rejected` Records Are Handled

Inspected `server/src/scripts/research-ingest/validate.js` and `server/src/scripts/importResearchHeritage.js`.

### `validate.js` — `checkRecordSchemaAndSources` (lines 59–162)

| Condition | Effect |
|---|---|
| `verification_status: "needs_review"` | Valid status (in `VALID_VERIFICATION`). **No review reason added by itself.** |
| `verification_status: "rejected"` | Adds review reason: quarantined for manual review. |
| `confidence: "low"` | Adds review reason: low research confidence requires manual review. |
| `sources.length < 2` | Adds review reason: dual-source standard requires manual review. |

Records flow in `validateRecords` (lines 247–342):
- Schema errors → `invalid`
- Duplicate title+district / research_id → `duplicates`
- Review reasons > 0 → `manualReview`
- Otherwise → `valid` (ready to insert)

### `importResearchHeritage.js` — `resolveRecordStatus` (lines 214–231)

| `verification_status` | `heritage_records.status` |
|---|---|
| `verified` | `Published` |
| `needs_review` (or anything else) | `Draft` |

### Batch05 precedent (`research/reports/BD-HER-DHA-05-validation.md`)

All 12 records imported as `Draft` status; 0 manual review; 0 invalid. Confirms `needs_review` (or any non-`verified` status) maps to `Draft`, not a block.

---

## 2. Can `needs_review` Records Be Imported as Drafts?

**Yes.** Records with `verification_status: "needs_review"` and `confidence` of `medium` or `high`, with ≥2 non-Wikipedia sources, pass validation as `valid` and are imported with `heritage_records.status = 'Draft'`. They do **not** require manual review unless an additional review reason exists (e.g. low confidence, rejected status, single source).

### Batch06 corrected classification

| Record | verification_status | Confidence | Sources | Validator bucket | Import status |
|---|---|---|---|---|---|
| 06-001 Mohera Zamindar Bari | needs_review | medium | 6 | valid | Draft |
| 06-002 Bhawal National Park | needs_review | high | 6 | valid | Draft |
| 06-003 Floating Garden Gopalganj | needs_review | high | 4 | valid | Draft |
| 06-004 Chanda Beel Wetland | needs_review | medium | 4 | valid | Draft |
| 06-005 Sholakia Eidgah | needs_review | medium | 3 | valid | Draft |
| 06-006 Austagram Artisanal Cheese | needs_review | high | 3 | valid | Draft |
| 06-007 Hazari Gur of Jhitka | needs_review | medium | 3 | valid | Draft |
| 06-008 Ashrafpur Copperplates | **rejected** | **low** | 4 | manualReview | HOLD |

**Correction from audit:** The quality audit incorrectly stated all 7 records 001–007 need manual review. They do not — only record 008 (`rejected` + `low` confidence) is held. Records 001–007 are importable as `Draft`.

---

## 3. Accepted-Record List Correction (section 3 of part-01.md)

**Done.** Section 3 header and entries updated with actual JSON titles, districts, and `category_suggestion` values:

| # | research_id | Title | District | Category |
|---|---|---|---|---|
| 1 | 06-001 | Mohera Zamindar Bari | Tangail | landmarks |
| 2 | 06-002 | Bhawal National Park and Sal Forest Ecosystem | Gazipur | geography |
| 3 | 06-003 | Traditional Floating Garden Agriculture (Baira/Dhap) of Gopalganj | Gopalganj | agriculture |
| 4 | 06-004 | Chanda Beel Wetland | Gopalganj | geography |
| 5 | 06-005 | Sholakia Eidgah | Kishoreganj | culture |
| 6 | 06-006 | Austagram Artisanal Cheese | Kishoreganj | traditional-food |
| 7 | 06-007 | Hazari Gur of Jhitka | Manikganj | traditional-food |
| 8 | 06-008 | Ashrafpur Copperplates Archaeological Locality | Narsingdi | history (HOLD) |

Record 001 title placeholder `[Title]` → `Mohera Zamindar Bari`.
Records 002–008 `[category]` placeholders → actual `category_suggestion` values.
Record 008 marked `— HOLD (verification_status: rejected, confidence: low; pending primary archive verification)`.

**JSON objects (lines 57–723) preserved unchanged.**

---

## 4. Record 008 on HOLD

**Confirmed.** Record 008 (`Ashrafpur Copperplates Archaeological Locality`) remains on HOLD:
- `verification_status: "rejected"` unchanged
- `confidence: "low"` unchanged
- Reason: conflicting district attributions — 1904–1906 colonial records (Laskar, Memoirs of Asiatic Society of Bengal) place find-spot at "Ashrafpur, Police Station of Raipura in Dacca district" (modern Narsingdi region); a December 2017 Journal of the Asiatic Society of Bangladesh article claims "found at Ashrafpur village in Comilla." Exact cadastral mouza and modern upazila (Raipura vs. Shibpur, Narsingdi) require primary archive inspection of Laskar (1906) pp. 85–91 and Indian Museum, Kolkata accession logs.

No changes made to record 008's JSON object.

---

## 5. Records 009–012 Preserved as Future Pending Slots

**Confirmed.** Records 009–012 remain as placeholders in section 3:
- `BD-HER-DHA-06-009` through `BD-HER-DHA-06-012` each show `[Title]` / `[District]` / `[category]` with `— future pending slot`.
- No JSON records created for them.
- No changes to section 2 (Candidate-by-Candidate Assessment) placeholders — left as-is per task scope (only section 3 accepted list was corrected).

---

## 6. Manifest Mismatch Analysis

Current `manifest.json`:
```json
{
  "batch_id": "BD-HER-DHA-06",
  "parts": [
    {
      "part_number": 1,
      "label": "BD-HER-DHA-06.md",
      "sha256": "<COMPUTE_AFTER_CONTENT_FINALIZED>",
      "bytes": <COMPUTE_AFTER_CONTENT_FINALIZED>
    }
  ]
}
```

### Issues identified

| Field | Current | Correct |
|---|---|---|
| `label` | `"BD-HER-DHA-06.md"` | `"part-01.md"` (matches actual filename `research/raw/BD-HER-DHA-06/part-01.md`) |
| `sha256` | placeholder string | SHA-256 hex digest |
| `bytes` | placeholder (not valid JSON number) | byte count |

### Hash/byte generation process (from `extract.js` `fingerprintRaw`, lines 9–17)

1. Normalize line endings: `text.replace(/\r\n/g, '\n')`
2. `sha256 = crypto.createHash('sha256').update(normalized, 'utf8').digest('hex')`
3. `bytes = Buffer.byteLength(normalized, 'utf8')`

The `runIngestPreview` function (importResearchHeritage.js lines 650–661) also writes `manifest.json` with `rawMetadata` containing `sha256` and `bytes` computed this way when the part label ends in `.md`.

**Not calculated or written.** Manifest correction deferred until normalization is explicitly authorized, per task constraints.

---

## 7. Source-Verification Coverage Review

### URLs spot-checked live (accessible, content confirms record claims)

| Record | URL | What it confirms |
|---|---|---|
| 001 | `https://police.portal.gov.bd/pages/static-pages/6922e09a933eb65569e27c82` | PTC Tangail at Mohera, 1972 ZPTS start, 1990 upgrade to PTC |
| 002 | `https://bforest.gov.bd/pages/static-pages/6922dca5933eb65569e116c0` | Bhawal NP 1982 establishment, 5,022 ha, Gazipur Sadar & Sreepur |

### Source URLs NOT yet verified (require live fetch)

| Record | Unchecked URLs |
|---|---|
| 001 | tangail.gov.bd tourist-spot page; mirzapur.tangail.gov.bd; bdnews24.com image page; thedailystar.net staycations; tbsnews.net video |
| 002 | sufal.bforest.gov.bd Red List PDF; bforest.gov.bd management plan page; en.banglapedia.org Madhupur Tract; nepjol.org; researchgate.net; thedailystar.net HC injunction; thedailystar.net 584 ha |
| 003 | fao.org GIAHS page; openknowledge.fao.org; portals.iucn.org PDF; researchgate.net Irfanullah; bssnews.net |
| 004 | portals.iucn.org 2005-086 PDF; en.banglapedia.org Gopalganj-Khulna Beel; bssnews.net 57622; researchgate.net Next Research 2026 |
| 005 | bssnews.net 370386; thedailystar.net 4133381; prothomalo.com 48hmk2sgih |
| 006 | cabidigitallibrary.org DOI page; bssnews.net 195457; prothomalo.com recipe; tbsnews.net feature; tbsnews.net 2023 feature |
| 007 | bonikbarta.com; prothomalo.com mx60arv73b; bssnews.net 30761 |
| 008 | en.banglapedia.org Khadga Dynasty; archive.org Benoychandra Sen; wikimedia.org Proceedings 1904; asiaticsociety.org.bd JASB 2017 |

### Factual claims NOT verified (no corrections invented)

All factual claims within `historical_background`, `summary`, `current_condition`, etc. rely on cited sources but have not been independently verified against live pages (except the two spot-checks above). Per task constraints, no corrections were invented and no records were marked verified without evidence.

Notable unverified claims:
- Record 001: founding family names, 1971 Liberation War oral account, bdnews24 March 2026 report details
- Record 002: 5,022 vs 5,022.2 ha discrepancy; 584 ha army transfer; 2026 High Court injunction details
- Record 003: FAO 2,500 ha tri-district figure; 1,800 DAE farmers; century-old Mitradanga beds
- Record 004: >100 fish / 150 plants / >50 bird species counts (2005 IUCN); ~1,000 peat-coal families
- Record 005: 1828 founding tradition; 4.35 vs 3.5 acre waqf discrepancy; Tk 17 crore project
- Record 006: ~300-year Mughal oral tradition; 10–25 cheesemakers; GI certificate April/May 2025
- Record 007: ~200-year tradition; founder identity (Minhaj Uddin Hazari vs Hazari Pramanik); GI June 2026
- Record 008: 1884/1885 discovery date; Narsingdi vs Comilla conflicting attribution; Indian Museum custody

---

## 8. Remediation Summary & Next Steps (Awaiting Approval)

### Completed
- Inspected `validate.js`, `importResearchHeritage.js`, `extract.js`, `report.js`
- Reviewed Batch05 validation report and normalized output as precedent
- Determined `needs_review` → importable as `Draft`; `rejected` + `low` → HOLD
- Corrected section 3 accepted-record list with actual titles/districts/categories
- Kept record 008 on HOLD (no JSON changes)
- Preserved records 009–012 as future pending slots (no records created)
- Analyzed manifest mismatch (label → `part-01.md`; hash/bytes via `fingerprintRaw`)
- Reviewed source-verification coverage (2 URLs live-checked; rest unchecked)

### Not done (require explicit authorization)
1. **Manifest correction:** Update `label` to `"part-01.md"`, compute `sha256` and `bytes` via `fingerprintRaw`, write `manifest.json`
2. **Placeholder sections:** Section 1 (methodology `[N]`), section 2 (candidate assessment placeholders), sections 5–7 (bibliography, duplicate review, gaps), section 8 (statistics) remain as `[N]`/`[Source entries]` placeholders
3. **Validation preview:** Run `importResearchHeritage.js` in offline preview mode with `includeIds` for records 001–007 and `excludeIds` for 008, to confirm zero-drop accounting and Draft status mapping
4. **Import:** Requires `--approve --preview-hash` — not executed
5. **Source verification:** Live-fetch remaining unchecked URLs; verify factual claims against sources

### Batch readiness
- **Records 001–007:** Ready for import as `Draft` (pending preview + approval)
- **Record 008:** HOLD — blocked by `rejected` + `low` confidence; requires primary archive verification
- **Overall batch:** NOT READY for full import until record 008 is resolved or excluded via `--exclude-ids`
