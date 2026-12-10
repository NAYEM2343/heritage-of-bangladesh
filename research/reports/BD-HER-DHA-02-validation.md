# Research Heritage Import Preview & Validation Report

- **Batch ID:** `BD-HER-DHA-02`
- **Generated At:** 2026-12-10T06:20:01.919Z
- **Preview Approval Hash:** `0871c367c6d6688ee9144790de17c669547a2a1458ad3cff6dfdabedc7e09f9a`
- **Database Mode:** Live heritage_records schema & duplicate check verified (read-only)

## Accounting (Zero-Silent-Drop Check)
| Classification | Count |
|---|---:|
| Raw Report Parts Saved | 1 |
| Total Extracted JSON Objects | 13 |
| Valid (Ready to Insert) | 10 |
| Excluded by Approved Scope Filter | 3 |
| Duplicates (Batch, Prior Batch, or DB) | 0 |
| Requiring Manual Review | 0 |
| Invalid (Schema/Mapping Errors) | 0 |
| Malformed / Truncated JSON Blocks | 0 |
| Zero-Drop Invariant Passed | YES |

## Records Queued for INSERT (Pending Explicit Approval)

| Research ID | Title | District | Category | Status | Sources | Warnings |
|---|---|---|---|---|---:|---|
| `BD-HER-DHA-02-001` | Khalia Raja Ram Temple | Madaripur | `landmarks` | `Draft` | 4 | None |
| `BD-HER-DHA-02-002` | Teota Zamindar Bari | Manikganj | `landmarks` | `Draft` | 4 | None |
| `BD-HER-DHA-02-003` | Baba Adam's Mosque and Tomb | Munshiganj | `landmarks` | `Draft` | 4 | None |
| `BD-HER-DHA-02-004` | Majlis Aulia Mosque (Pathrail Mosque) | Faridpur | `landmarks` | `Draft` | 4 | None |
| `BD-HER-DHA-02-005` | Goaldi Mosque | Narayanganj | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-02-006` | Hajiganj Fort (Khizirpur Fort) | Narayanganj | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-02-009` | Khan Mohammad Mridha Mosque | Dhaka | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-02-010` | Armenian Apostolic Church of the Holy Resurrection | Dhaka | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-02-012` | Bhawal Rajbari and Estate Complex | Gazipur | `landmarks` | `Draft` | 3 | Summary is 519 chars; will be word-boundary truncated to <=500 for heritage_records.summary and preserved in attributes_json.full_summary. |
| `BD-HER-DHA-02-013` | Parulia Shahi Mosque | Narsingdi | `landmarks` | `Draft` | 3 | Unsupported prose claims (1904 earthquake, Murshid Quli Khan kinship, Isa Khan descent, and adjacent single-domed mausoleum details are not listed in sources[].supports) flagged for subsequent editorial citation correction before publishing. |

## Proposed Destination Relationships (Pending Explicit Approval)

| Research ID | Heritage Title | Destination ID | Destination Name | District | Already Linked |
|---|---|---:|---|---|---|
| `BD-HER-DHA-02-001` | Khalia Raja Ram Temple | 40 | Raja Ram Temple | Madaripur | NO (insert) |
| `BD-HER-DHA-02-003` | Baba Adam's Mosque and Tomb | 21 | Baba Adam's Mosque | Munshiganj | NO (insert) |
| `BD-HER-DHA-02-004` | Majlis Aulia Mosque (Pathrail Mosque) | 31 | Pathrail Mosque | Faridpur | NO (insert) |
| `BD-HER-DHA-02-005` | Goaldi Mosque | 13 | Goaldi Mosque | Narayanganj | NO (insert) |
| `BD-HER-DHA-02-010` | Armenian Apostolic Church of the Holy Resurrection | 5 | Armenian Church of the Holy Resurrection | Dhaka | NO (insert) |
| `BD-HER-DHA-02-013` | Parulia Shahi Mosque | 26 | Parulia Shahi Mosque | Narsingdi | NO (insert) |

## Excluded Records (Retained in Raw Research Unchanged)

- `BD-HER-DHA-02-007` (Qutub Mosque (Kutub Shah Mosque), Kishoreganj): Explicitly excluded by approved batch scope filter.
- `BD-HER-DHA-02-008` (Jangalbari Fort, Kishoreganj): Explicitly excluded by approved batch scope filter.
- `BD-HER-DHA-02-011` (Khelaram Data Temple, Dhaka): Explicitly excluded by approved batch scope filter.

## Explicit Approval Command (Run Only After Reviewing This Preview)
```powershell
node server/src/scripts/importResearchHeritage.js --batch BD-HER-DHA-02 --approve --preview-hash 0871c367c6d6688ee9144790de17c669547a2a1458ad3cff6dfdabedc7e09f9a
```