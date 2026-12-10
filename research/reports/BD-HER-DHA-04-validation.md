# Research Heritage Import Preview & Validation Report

- **Batch ID:** `BD-HER-DHA-04`
- **Generated At:** 2026-12-10T07:20:41.080Z
- **Preview Approval Hash:** `c82a6d63c10ddc85457e7e7baf0d41ee93860d1be9a05bb449ea597f65ee434f`
- **Database Mode:** Live heritage_records schema & duplicate check verified (read-only)

## Accounting (Zero-Silent-Drop Check)
| Classification | Count |
|---|---:|
| Raw Report Parts Saved | 1 |
| Total Extracted JSON Objects | 15 |
| Valid (Ready to Insert) | 15 |
| Excluded by Approved Scope Filter | 0 |
| Duplicates (Batch, Prior Batch, or DB) | 0 |
| Requiring Manual Review | 0 |
| Invalid (Schema/Mapping Errors) | 0 |
| Malformed / Truncated JSON Blocks | 0 |
| Zero-Drop Invariant Passed | YES |

## Records Queued for INSERT (Pending Explicit Approval)

| Research ID | Title | District | Category | Status | Sources | Warnings |
|---|---|---|---|---|---:|---|
| `BD-HER-DHA-04-001` | Nalia Jor-Bangla Temple | Rajbari | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-04-002` | Goalanda Ghat Historic Rail-Steamer River Port | Rajbari | `history` | `Draft` | 3 | None |
| `BD-HER-DHA-04-003` | Ancestral Homestead and Tomb of Haji Shariatullah | Madaripur | `history` | `Draft` | 3 | None |
| `BD-HER-DHA-04-004` | Auliapur Neelkuthi (Dunlop Indigo Factory Ruins) | Madaripur | `history` | `Draft` | 2 | None |
| `BD-HER-DHA-04-005` | Satair Mosque (Satair Shahi Jame Mosque) | Faridpur | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-04-006` | Polli Kobi Jasimuddin Homestead and Memorial Complex | Faridpur | `history` | `Draft` | 3 | None |
| `BD-HER-DHA-04-007` | St. Nicholas of Tolentino Church, Nagori | Gazipur | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-04-008` | Dardaria Fort (Ranir Vita Archaeological Site) | Gazipur | `history` | `Draft` | 2 | None |
| `BD-HER-DHA-04-009` | Ancestral Residence and Mausoleum Complex of Bangabandhu Sheikh Mujibur Rahman, Tungipara | Gopalganj | `history` | `Draft` | 5 | None |
| `BD-HER-DHA-04-010` | Bhai Girish Chandra Sen Ancestral Homestead and Museum | Narsingdi | `history` | `Draft` | 3 | None |
| `BD-HER-DHA-04-011` | Dhanbari Nawab Palace (Nawab Manzil) and Shahi Mosque | Tangail | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-04-012` | Kadim Hamdani Mosque (Kadim Hamjani Jami Mosque) | Tangail | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-04-013` | Gorai Mosque (Guroi Shahi Mosque) | Kishoreganj | `landmarks` | `Draft` | 2 | None |
| `BD-HER-DHA-04-014` | Temple Complex of Poet Chandrabati and Dwija Bansidas | Kishoreganj | `landmarks` | `Draft` | 3 | None |
| `BD-HER-DHA-04-015` | Machain Shahi Jami Mosque | Manikganj | `landmarks` | `Draft` | 2 | None |

## Proposed Destination Relationships (Pending Explicit Approval)

| Research ID | Heritage Title | Destination ID | Destination Name | District | Already Linked |
|---|---|---:|---|---|---|
| `BD-HER-DHA-04-005` | Satair Mosque (Satair Shahi Jame Mosque) | 32 | Satair Mosque | Faridpur | NO (insert) |
| `BD-HER-DHA-04-009` | Ancestral Residence and Mausoleum Complex of Bangabandhu Sheikh Mujibur Rahman, Tungipara | 38 | Tungipara Mausoleum Complex | Gopalganj | NO (insert) |
| `BD-HER-DHA-04-011` | Dhanbari Nawab Palace (Nawab Manzil) and Shahi Mosque | 30 | Dhanbari Nawab Palace | Tangail | NO (insert) |
| `BD-HER-DHA-04-013` | Gorai Mosque (Guroi Shahi Mosque) | 36 | Guroi Shahi Mosque | Kishoreganj | NO (insert) |
| `BD-HER-DHA-04-015` | Machain Shahi Jami Mosque | 20 | Machain Shahi Mosque | Manikganj | NO (insert) |

## Explicit Approval Command (Run Only After Reviewing This Preview)
```powershell
node server/src/scripts/importResearchHeritage.js --batch BD-HER-DHA-04 --approve --preview-hash c82a6d63c10ddc85457e7e7baf0d41ee93860d1be9a05bb449ea597f65ee434f
```