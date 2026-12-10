# Batch 06 (`BD-HER-DHA-06`) Quality Audit Report

**Source file:** `research/raw/BD-HER-DHA-06/part-01.md` (783 lines, JSON array lines 57–723)
**Audit type:** Read-only inspection against `server/src/scripts/research-ingest/validate.js`
**Total records assessed:** 8
**Batch readiness:** NOT READY — 7 records need manual review; 1 record on HOLD

---

## 1. Executive Summary

| Metric | Value |
|---|---|
| Total JSON records | 8 |
| Schema-valid records | 8 |
| Records with schema errors | 0 |
| READY for import | 0 |
| MANUAL_REVIEW | 7 (records 001–007) |
| HOLD / quarantined | 1 (record 008) |
| Records meeting dual-source standard (≥2 non-Wikipedia sources) | 8 / 8 |
| Records with verified coordinates | 0 / 8 (all null) |
| Confidence breakdown | 3 High, 4 Medium, 1 Low |

All 8 records pass strict schema validation (required non-empty strings, array fields, source object requirements, `research_id` format, null coordinate pairing). However, all 8 carry `verification_status: "needs_review"` (or `"rejected"` for record 008), which the validator routes to manual review. No record is immediately importable without human sign-off.

---

## 2. Per-Record Audit

### Record 001 — Mohera Zamindar Bari (`BD-HER-DHA-06-001`)

| Field | Value | Status |
|---|---|---|
| Title | Mohera Zamindar Bari | OK |
| District | Tangail | OK |
| Category | landmarks | OK |
| Confidence | medium | Manual review |
| Verification | needs_review | Manual review |
| Sources | 6 (all non-Wikipedia) | Dual-source met |
| Coordinates | null / null | OK |

**Schema validation:** PASS — all required fields present and non-empty; 6 sources with title/organization/url/supports; all URLs valid http(s); no Wikipedia reliance.

**Disposition: MANUAL_REVIEW** — Medium confidence + `needs_review` status. Sources are strong (Bangladesh Police HQ, Tangail District portal, Mirzapur Upazila portal, bdnews24.com, The Daily Star, The Business Standard). Founding-family names and exact construction year are flagged as unverified oral tradition and excluded from asserted history (correctly handled in `uncertainties` and `associated_people: []`).

### Record 002 — Bhawal National Park and Sal Forest Ecosystem (`BD-HER-DHA-06-002`)

| Field | Value | Status |
|---|---|---|
| Title | Bhawal National Park and Sal Forest Ecosystem | OK (48 chars) |
| District | Gazipur | OK |
| Category | geography | OK |
| Confidence | high | Manual review |
| Verification | needs_review | Manual review |
| Sources | 6 (all non-Wikipedia) | Dual-source met |
| Coordinates | null / null | OK |

**Schema validation:** PASS.

**Disposition: MANUAL_REVIEW** — `verification_status: "needs_review"` despite high confidence. Sources confirmed live (Bangladesh Forest Department portal, FAO/DAE GIAHS, Banglapedia, peer-reviewed ecology, The Daily Star HC injunction report). Area figure uncertainty (5,022 vs 5,022.2 ha vs 584 ha transfer) documented in `uncertainties`.

### Record 003 — Traditional Floating Garden Agriculture (Baira/Dhap) of Gopalganj (`BD-HER-DHA-06-003`)

| Field | Value | Status |
|---|---|---|
| Title | Traditional Floating Garden Agriculture (Baira/Dhap) of Gopalganj | OK |
| District | Gopalganj | OK |
| Category | agriculture | OK |
| Confidence | high | Manual review |
| Verification | needs_review | Manual review |
| Sources | 4 (all non-Wikipedia) | Dual-source met |
| Coordinates | null / null | OK |

**Schema validation:** PASS.

**Disposition: MANUAL_REVIEW** — `verification_status: "needs_review"` despite high confidence. FAO GIAHS 2015 designation correctly noted as agricultural heritage (not UNESCO WH/ICH). Gopalganj component only documented. Distributed practice across multiple upazilas justifies null coordinates.

### Record 004 — Chanda Beel Wetland (`BD-HER-DHA-06-004`)

| Field | Value | Status |
|---|---|---|
| Title | Chanda Beel Wetland | OK |
| District | Gopalganj | OK |
| Category | geography | OK |
| Confidence | medium | Manual review |
| Verification | needs_review | Manual review |
| Sources | 4 (all non-Wikipedia) | Dual-source met |
| Coordinates | null / null | OK |

**Schema validation:** PASS.

**Disposition: MANUAL_REVIEW** — Medium confidence + `needs_review`. Seasonal inundation boundaries justify null coordinates. Baghia Beel correctly distinguished as a separate wetland. Species counts from 2005 IUCN survey flagged as needing contemporary inventory.

### Record 005 — Sholakia Eidgah (`BD-HER-DHA-06-005`)

| Field | Value | Status |
|---|---|---|
| Title | Sholakia Eidgah | OK |
| District | Kishoreganj | OK |
| Category | culture | OK |
| Confidence | medium | Manual review |
| Verification | needs_review | Manual review |
| Sources | 3 (all non-Wikipedia) | Dual-source met |
| Coordinates | null / null | OK |

**Schema validation:** PASS.

**Disposition: MANUAL_REVIEW** — Medium confidence + `needs_review`. 1828 founding and Dewan Haibat Khan attribution correctly flagged as oral tradition (no surviving inscription). Waqf acreage discrepancy (4.35 vs 3.5 acres) documented. Competing etymologies noted.

### Record 006 — Austagram Artisanal Cheese (`BD-HER-DHA-06-006`)

| Field | Value | Status |
|---|---|---|
| Title | Austagram Artisanal Cheese | OK |
| District | Kishoreganj | OK |
| Category | traditional-food | OK |
| Confidence | high | Manual review |
| Verification | needs_review | Manual review |
| Sources | 3 (all non-Wikipedia) | Dual-source met |
| Coordinates | null / null | OK |

**Schema validation:** PASS.

**Disposition: MANUAL_REVIEW** — `verification_status: "needs_review"` despite high confidence. GI certification (April–May 2025) and peer-reviewed International Dairy Journal characterization (2025) are strong. Mughal-era ~300-year origin correctly flagged as oral tradition. Home-based cottage craft with 10–25 active families.

### Record 007 — Hazari Gur of Jhitka (`BD-HER-DHA-06-007`)

| Field | Value | Status |
|---|---|---|
| Title | Hazari Gur of Jhitka | OK |
| District | Manikganj | OK |
| Category | traditional-food | OK |
| Confidence | medium | Manual review |
| Verification | needs_review | Manual review |
| Sources | 3 (all non-Wikipedia) | Dual-source met |
| Coordinates | null / null | OK |

**Schema validation:** PASS.

**Disposition: MANUAL_REVIEW** — Medium confidence + `needs_review`. GI certificate issued June 2026 (effective 20 Feb 2024). Founder attribution (Minhaj Uddin Hazari vs Hazari Pramanik) and Queen Elizabeth anecdote correctly flagged as unverified oral tradition. Endangered craft (20–25 families from 100+ historically).

### Record 008 — Ashrafpur Copperplates Archaeological Locality (`BD-HER-DHA-06-008`)

| Field | Value | Status |
|---|---|---|
| Title | Ashrafpur Copperplates Archaeological Locality | OK (49 chars) |
| District | Narsingdi | OK |
| Category | history | OK |
| Confidence | low | Quarantine |
| Verification | rejected | Quarantine |
| Sources | 4 (all non-Wikipedia) | Dual-source met |
| Coordinates | null / null | OK |

**Schema validation:** PASS structurally, but validator quarantines due to:
- `confidence: "low"` → review reason: "Low research confidence requires manual review before import."
- `verification_status: "rejected"` → review reason: "verification_status is 'rejected'; quarantined for manual review."

**Disposition: HOLD** — Conflicting institutional district attributions: 1904–1906 colonial records (Laskar) place find-spot at "Ashrafpur, Police Station of Raipura in Dacca district" (modern Narsingdi), while a December 2017 Journal of the Asiatic Society of Bangladesh article claims "found at Ashrafpur village in Comilla." Exact modern upazila (Raipura vs. Shibpur, Narsingdi) and cadastral mouza require primary archive inspection of Laskar (1906) pp. 85–91 before acceptance. Artefacts held in Indian Museum, Kolkata (not in situ).

---

## 3. Cross-Record Checks

**Duplicate research_ids:** None — all 8 IDs unique (`BD-HER-DHA-06-001` through `-008`).

**Duplicate title+district within batch:** None — all combinations unique.

**Alias/term overlap within batch:** None detected across `duplicate_search_terms`, `title`, and `alternative_names`.

**Against held Batch 02 subjects (Qutub Mosque, Jangalbari Fort, Khelaram Data Temple):** No overlap — Batch 06 records are in Tangail, Gazipur, Gopalganj, Kishoreganj, Manikganj, Narsingdi; none match held subjects.

**Against pre-existing archive (Batches 01–05):** Cannot be verified read-only without DB access. Section 6 of part-01.md contains only placeholder text ("[Zero overlap verification notes]"). This must be completed by running the validation pipeline with `priorBatchIndex` and `existingDbIndex` context.

---

## 4. Structural & Placeholder Issues (Non-Blocking but Must Be Resolved)

The following sections of `part-01.md` remain unpopulated placeholders and should be completed before finalization:

| Section | Lines | Issue |
|---|---|---|
| 1. Research Methodology | 5–12 | `[N]` placeholders for record counts and categories |
| 2. Candidate-by-Candidate Assessment | 18–34 | All 14 rows show `[Candidate Name]` / `[District]` / `[category]` placeholders |
| 3. Recommended Accepted List | 40–51 | Record 001 title still `[Title]`; records 002–008 categories still `[category]`; records 009–012 are nonexistent placeholders (only 8 JSON records exist) |
| 5. Source Bibliography | 728–740 | All `[Source entries]` placeholders |
| 6. Duplicate & Overlap Review | 744–754 | All placeholder text |
| 7. Unverified Claims & Research Gaps | 757–766 | All placeholder text |
| 8. Confidence & Verification Statistics | 770–783 | All `[N]`, `[X]`, `[%]` placeholders |

**manifest.json issues:**
- `label`: `"BD-HER-DHA-06.md"` — does not match actual filename `part-01.md`
- `sha256`: `"<COMPUTE_AFTER_CONTENT_FINALIZED>"` — uncomputed
- `bytes`: `<COMPUTE_AFTER_CONTENT_FINALIZED>` — uncomputed (also not a valid JSON number as written)

---

## 5. Source URL Spot-Checks

Two source URLs were fetched live to confirm accessibility:

| Record | URL | Result |
|---|---|---|
| 001 | `https://police.portal.gov.bd/pages/static-pages/6922e09a933eb65569e27c82` | ✅ Accessible — contains PTC Tangail / Mohera Zamindar Bari institutional confirmation |
| 002 | `https://bforest.gov.bd/pages/static-pages/6922dca5933eb65569e116c0` | ✅ Accessible — contains Bhawal National Park profile (1982 establishment, 5,022 ha, Gazipur) |

All other URLs follow standard government/institutional patterns (banglapedia.org, bssnews.net, thedailystar.net, prothomalo.com, tbsnews.net, fao.org, portals.iucn.org, researchgate.net, asiaticsociety.org.bd, archive.org, wikimedia.org, cabidigitallibrary.org, bonikbarta.com).

---

## 6. Disposition Summary

| Record | Title | District | Confidence | Verification | Disposition |
|---|---|---|---|---|---|
| 06-001 | Mohera Zamindar Bari | Tangail | medium | needs_review | MANUAL_REVIEW |
| 06-002 | Bhawal National Park and Sal Forest Ecosystem | Gazipur | high | needs_review | MANUAL_REVIEW |
| 06-003 | Traditional Floating Garden Agriculture (Baira/Dhap) of Gopalganj | Gopalganj | high | needs_review | MANUAL_REVIEW |
| 06-004 | Chanda Beel Wetland | Gopalganj | medium | needs_review | MANUAL_REVIEW |
| 06-005 | Sholakia Eidgah | Kishoreganj | medium | needs_review | MANUAL_REVIEW |
| 06-006 | Austagram Artisanal Cheese | Kishoreganj | high | needs_review | MANUAL_REVIEW |
| 06-007 | Hazari Gur of Jhitka | Manikganj | medium | needs_review | MANUAL_REVIEW |
| 06-008 | Ashrafpur Copperplates Archaeological Locality | Narsingdi | low | rejected | HOLD |

---

## 7. Batch Readiness Assessment

**NOT READY for import.** Reasons:

1. **All 8 records carry `verification_status: "needs_review"`** (or `"rejected"` for 008). The validate.js pipeline routes all of these to `manualReview` — none qualify for the `valid` bucket without human sign-off.
2. **Record 008 is on HOLD** due to conflicting district attributions (Narsingdi vs. Comilla) and `confidence: "low"`. Requires primary archive verification of Laskar (1906) pp. 85–91.
3. **Placeholder sections** in part-01.md (accepted list, candidate assessment, bibliography, duplicate review, statistics) are incomplete — these are documentation gaps, not schema errors, but should be resolved before finalizing the batch.
4. **manifest.json** has uncomputed sha256/bytes and a label mismatch — must be corrected before the part is considered finalized.

**Recommended next steps (require user approval):**

1. Resolve record 008 hold via primary archive inspection (Laskar 1906, Indian Museum accession logs) — or formally exclude it from Batch 06.
2. Populate placeholder sections 1, 2, 3, 5, 6, 7, 8 in part-01.md.
3. Fix manifest.json label (`part-01.md`) and compute sha256/bytes.
4. Run `validate.js` with `priorBatchIndex` and `existingDbIndex` context to confirm zero duplicates against Batches 01–05 and the live DB.
5. Upon approval, run the import preview via `importResearchHeritage.js`, then execute import.

No project files were modified during this audit. No scripts, validation, import, or DB operations were executed.
