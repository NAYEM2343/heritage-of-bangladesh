# Research Heritage Import Preview & Validation Report

- **Batch ID:** `BD-HER-DHA-02`
- **Generated At:** 2026-12-10T06:10:18.889Z
- **Preview Approval Hash:** `5e0ba47b3d0b39ce57b70e368a5707793e29b57eda85016a162373e438b2a60b`
- **Database Mode:** Live heritage_records schema & duplicate check verified (read-only)

## Accounting (Zero-Silent-Drop Check)
| Classification | Count |
|---|---:|
| Raw Report Parts Saved | 1 |
| Total Extracted JSON Objects | 13 |
| Valid (Ready to Insert) | 13 |
| Duplicates (Batch, Prior Batch, or DB) | 0 |
| Requiring Manual Review | 0 |
| Invalid (Schema/Mapping Errors) | 0 |
| Malformed / Truncated JSON Blocks | 0 |
| Zero-Drop Invariant Passed | YES |

## Records Queued for INSERT (Pending Explicit Approval)

| Research ID | Title | District | Category | Status | Sources | Warnings |
|---|---|---|---|---|---:|---|
| `BD-HER-DHA-02-001` | Khalia Raja Ram Temple | Madaripur | `landmarks` | `Draft` | 4 | None |
| `BD-HER-DHA-02-002` | Teota Zamindar Bari | Manikganj | `history` | `Draft` | 4 | None |
| `BD-HER-DHA-02-003` | Baba Adam's Mosque and Tomb | Munshiganj | `landmarks` | `Draft` | 4 | None |
| `BD-HER-DHA-02-004` | Majlis Aulia Mosque (Pathrail Mosque) | Faridpur | `landmarks` | `Draft` | 4 | None |
| `BD-HER-DHA-02-005` | Goaldi Mosque | Narayanganj | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-02-006` | Hajiganj Fort (Khizirpur Fort) | Narayanganj | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-02-007` | Qutub Mosque (Kutub Shah Mosque) | Kishoreganj | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-02-008` | Jangalbari Fort | Kishoreganj | `history` | `Draft` | 3 | None |
| `BD-HER-DHA-02-009` | Khan Mohammad Mridha Mosque | Dhaka | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-02-010` | Armenian Apostolic Church of the Holy Resurrection | Dhaka | `history` | `Draft` | 3 | None |
| `BD-HER-DHA-02-011` | Khelaram Data Temple | Dhaka | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-02-012` | Bhawal Rajbari and Estate Complex | Gazipur | `landmarks` | `Draft` | 3 | Summary is 519 chars; will be word-boundary truncated to <=500 for heritage_records.summary and preserved in attributes_json.full_summary. |
| `BD-HER-DHA-02-013` | Parulia Shahi Mosque | Narsingdi | `landmarks` | `Draft` | 3 | None |

## Explicit Approval Command (Run Only After Reviewing This Preview)
```bash
node server/src/scripts/importResearchHeritage.js --batch BD-HER-DHA-02 --approve --preview-hash 5e0ba47b3d0b39ce57b70e368a5707793e29b57eda85016a162373e438b2a60b
```