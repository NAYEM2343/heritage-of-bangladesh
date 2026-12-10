# Research Heritage Import Preview & Validation Report

- **Batch ID:** `BD-HER-DHA-05`
- **Generated At:** 2026-12-10T13:21:51.751Z
- **Preview Approval Hash:** `9b996158d93cd9dd860db3691b2e21c8cf96c967e08f279ff9901f99f83568ad`
- **Database Mode:** Live heritage_records schema & duplicate check verified (read-only)

## Accounting (Zero-Silent-Drop Check)
| Classification | Count |
|---|---:|
| Raw Report Parts Saved | 1 |
| Total Extracted JSON Objects | 12 |
| Valid (Ready to Insert) | 12 |
| Excluded by Approved Scope Filter | 0 |
| Duplicates (Batch, Prior Batch, or DB) | 0 |
| Requiring Manual Review | 0 |
| Invalid (Schema/Mapping Errors) | 0 |
| Malformed / Truncated JSON Blocks | 0 |
| Zero-Drop Invariant Passed | YES |

## Records Queued for INSERT (Pending Explicit Approval)

| Research ID | Title | District | Category | Status | Sources | Warnings |
|---|---|---|---|---|---:|---|
| `BD-HER-DHA-05-001` | Mangal Shobhajatra on Pahela Baishakh | Dhaka | `culture` | `Draft` | 3 | None |
| `BD-HER-DHA-05-002` | Rickshaws and Rickshaw Painting in Dhaka | Dhaka | `arts-and-crafts` | `Draft` | 3 | None |
| `BD-HER-DHA-05-003` | Porabari Chamcham (Traditional Sweet of Tangail) | Tangail | `traditional-food` | `Draft` | 3 | None |
| `BD-HER-DHA-05-004` | Dhamrai Brassware and Metalcraft Tradition | Dhaka | `arts-and-crafts` | `Draft` | 3 | None |
| `BD-HER-DHA-05-005` | Madhupur National Park and Sal Forest Ecosystem | Tangail | `geography` | `Draft` | 3 | None |
| `BD-HER-DHA-05-006` | Star Mosque (Tara Masjid) | Dhaka | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-05-007` | Curzon Hall, University of Dhaka | Dhaka | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-05-008` | Central Shaheed Minar | Dhaka | `history` | `Draft` | 3 | None |
| `BD-HER-DHA-05-009` | Sonarang Twin Temples (Jora Mandir) | Munshiganj | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-05-010` | Shyamsiddhi Math (Shyamsiddhi Matha) | Munshiganj | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-05-011` | Bibi Maryam Mosque and Tomb | Narayanganj | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-05-012` | Murapara Palace (Murapara Zamindar Bari) | Narayanganj | `landmarks` | `Draft` | 3 | None |

## Proposed Destination Relationships (Pending Explicit Approval)

| Research ID | Heritage Title | Destination ID | Destination Name | District | Already Linked |
|---|---|---:|---|---|---|
| `BD-HER-DHA-05-005` | Madhupur National Park and Sal Forest Ecosystem | 27 | Madhupur National Park | Tangail | NO (insert) |
| `BD-HER-DHA-05-006` | Star Mosque (Tara Masjid) | 3 | Star Mosque (Tara Masjid) | Dhaka | NO (insert) |
| `BD-HER-DHA-05-007` | Curzon Hall, University of Dhaka | 7 | Curzon Hall | Dhaka | NO (insert) |
| `BD-HER-DHA-05-008` | Central Shaheed Minar | 10 | Central Shaheed Minar | Dhaka | NO (insert) |
| `BD-HER-DHA-05-009` | Sonarang Twin Temples (Jora Mandir) | 22 | Sonarang Twin Temples | Munshiganj | NO (insert) |
| `BD-HER-DHA-05-011` | Bibi Maryam Mosque and Tomb | 15 | Bibi Maryam Mosque | Narayanganj | NO (insert) |

## Explicit Approval Command (Run Only After Reviewing This Preview)
```powershell
node server/src/scripts/importResearchHeritage.js --batch BD-HER-DHA-05 --approve --preview-hash 9b996158d93cd9dd860db3691b2e21c8cf96c967e08f279ff9901f99f83568ad
```