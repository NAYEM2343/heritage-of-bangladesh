# Research Heritage Import Preview & Validation Report

- **Batch ID:** `BD-HER-DHA-06`
- **Generated At:** 2026-12-10T13:20:28.498Z
- **Preview Approval Hash:** `a3dd8449a21805580caca0ff10f47da174ddf0ddc699c9bc22776cdf7614aa2c`
- **Database Mode:** Live heritage_records schema & duplicate check verified (read-only)

## Accounting (Zero-Silent-Drop Check)
| Classification | Count |
|---|---:|
| Raw Report Parts Saved | 1 |
| Total Extracted JSON Objects | 8 |
| Valid (Ready to Insert) | 7 |
| Excluded by Approved Scope Filter | 1 |
| Duplicates (Batch, Prior Batch, or DB) | 0 |
| Requiring Manual Review | 0 |
| Invalid (Schema/Mapping Errors) | 0 |
| Malformed / Truncated JSON Blocks | 0 |
| Zero-Drop Invariant Passed | YES |

## Records Queued for INSERT (Pending Explicit Approval)

| Research ID | Title | District | Category | Status | Sources | Warnings |
|---|---|---|---|---|---:|---|
| `BD-HER-DHA-06-001` | Mohera Zamindar Bari | Tangail | `landmarks` | `Draft` | 6 | None |
| `BD-HER-DHA-06-002` | Bhawal National Park and Sal Forest Ecosystem | Gazipur | `geography` | `Draft` | 6 | None |
| `BD-HER-DHA-06-003` | Traditional Floating Garden Agriculture (Baira/Dhap) of Gopalganj | Gopalganj | `agriculture` | `Draft` | 4 | None |
| `BD-HER-DHA-06-004` | Chanda Beel Wetland | Gopalganj | `geography` | `Draft` | 4 | None |
| `BD-HER-DHA-06-005` | Sholakia Eidgah | Kishoreganj | `culture` | `Draft` | 3 | None |
| `BD-HER-DHA-06-006` | Austagram Artisanal Cheese | Kishoreganj | `traditional-food` | `Draft` | 4 | None |
| `BD-HER-DHA-06-007` | Hazari Gur of Jhitka | Manikganj | `traditional-food` | `Draft` | 3 | None |

## Proposed Destination Relationships (Pending Explicit Approval)

| Research ID | Heritage Title | Destination ID | Destination Name | District | Already Linked |
|---|---|---:|---|---|---|
| `BD-HER-DHA-06-002` | Bhawal National Park and Sal Forest Ecosystem | 16 | Bhawal National Park | Gazipur | NO (insert) |

## Excluded Records (Retained in Raw Research Unchanged)

- `BD-HER-DHA-06-008` (Ashrafpur Copperplates Archaeological Locality, Narsingdi): Explicitly excluded by approved batch scope filter.

## Explicit Approval Command (Run Only After Reviewing This Preview)
```powershell
node server/src/scripts/importResearchHeritage.js --batch BD-HER-DHA-06 --approve --preview-hash a3dd8449a21805580caca0ff10f47da174ddf0ddc699c9bc22776cdf7614aa2c
```