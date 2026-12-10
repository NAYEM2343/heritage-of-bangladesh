# Research Heritage Import Preview & Validation Report

- **Batch ID:** `BD-HER-DHA-03`
- **Generated At:** 2026-12-10T06:37:10.457Z
- **Preview Approval Hash:** `df48d34794683a429c314865164d759fba1f346f0e5ceac5b1b87fba6484f5f5`
- **Database Mode:** Live heritage_records schema & duplicate check verified (read-only)

## Accounting (Zero-Silent-Drop Check)
| Classification | Count |
|---|---:|
| Raw Report Parts Saved | 1 |
| Total Extracted JSON Objects | 13 |
| Valid (Ready to Insert) | 13 |
| Excluded by Approved Scope Filter | 0 |
| Duplicates (Batch, Prior Batch, or DB) | 0 |
| Requiring Manual Review | 0 |
| Invalid (Schema/Mapping Errors) | 0 |
| Malformed / Truncated JSON Blocks | 0 |
| Zero-Drop Invariant Passed | YES |

## Records Queued for INSERT (Pending Explicit Approval)

| Research ID | Title | District | Category | Status | Sources | Warnings |
|---|---|---|---|---|---:|---|
| `BD-HER-DHA-03-001` | Dhanuka Manasha Bari (Manasha and Durga Temples) | Shariatpur | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-03-002` | Rudrakar Math | Shariatpur | `history` | `Draft` | 2 | None |
| `BD-HER-DHA-03-003` | Tomb and Memorial Site of Mir Mosharraf Hossain (Padamdi) | Rajbari | `history` | `Draft` | 3 | None |
| `BD-HER-DHA-03-004` | Traditional Saree Weaving Art of Tangail | Tangail | `arts-and-crafts` | `Draft` | 5 | None |
| `BD-HER-DHA-03-005` | Baliati Palace and Museum | Manikganj | `landmarks` | `Draft` | 5 | None |
| `BD-HER-DHA-03-006` | Idrakpur Fort | Munshiganj | `landmarks` | `Draft` | 4 | None |
| `BD-HER-DHA-03-007` | Mirkadim Bridge (Pulghata Bridge) | Munshiganj | `history` | `Draft` | 4 | None |
| `BD-HER-DHA-03-008` | Raghurampur Buddhist Vihara (Vikrampura Vihara) | Munshiganj | `history` | `Draft` | 3 | Summary is 510 chars; will be word-boundary truncated to <=500 for heritage_records.summary and preserved in attributes_json.full_summary. |
| `BD-HER-DHA-03-009` | Panam Nagar (Panam City), Sonargaon | Narayanganj | `history` | `Draft` | 4 | Summary is 523 chars; will be word-boundary truncated to <=500 for heritage_records.summary and preserved in attributes_json.full_summary. |
| `BD-HER-DHA-03-010` | Tomb of Sultan Ghiyasuddin Azam Shah | Narayanganj | `history` | `Draft` | 2 | None |
| `BD-HER-DHA-03-011` | Ahsan Manzil Palace and Museum | Dhaka | `history` | `Draft` | 4 | Summary is 502 chars; will be word-boundary truncated to <=500 for heritage_records.summary and preserved in attributes_json.full_summary. |
| `BD-HER-DHA-03-012` | Sat Gumbad Mosque (Seven-Domed Mosque) | Dhaka | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-03-013` | Orakandi Thakurbari (Sree Sree Hari Mandir) and the Matua Movement Seat | Gopalganj | `landmarks` | `Draft` | 5 | Summary is 562 chars; will be word-boundary truncated to <=500 for heritage_records.summary and preserved in attributes_json.full_summary. |

## Proposed Destination Relationships (Pending Explicit Approval)

| Research ID | Heritage Title | Destination ID | Destination Name | District | Already Linked |
|---|---|---:|---|---|---|
| `BD-HER-DHA-03-011` | Ahsan Manzil Palace and Museum | 2 | Ahsan Manzil | Dhaka | NO (insert) |

## Explicit Approval Command (Run Only After Reviewing This Preview)
```powershell
node server/src/scripts/importResearchHeritage.js --batch BD-HER-DHA-03 --approve --preview-hash df48d34794683a429c314865164d759fba1f346f0e5ceac5b1b87fba6484f5f5
```