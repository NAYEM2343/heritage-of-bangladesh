# Research Heritage Import Preview & Validation Report

- **Batch ID:** `BD-HER-DHA-01`
- **Generated At:** 2026-12-10T05:48:50.008Z
- **Preview Approval Hash:** `d88c6d6054e2080571bf72a5f6d731b214f858202eaf08509fe263b39bae3ef4`
- **Database Mode:** Live heritage_records schema & duplicate check verified (read-only)

## Accounting (Zero-Silent-Drop Check)
| Classification | Count |
|---|---:|
| Raw Report Parts Saved | 1 |
| Total Extracted JSON Objects | 10 |
| Valid (Ready to Insert) | 0 |
| Duplicates (Batch, Prior Batch, or DB) | 10 |
| Requiring Manual Review | 0 |
| Invalid (Schema/Mapping Errors) | 0 |
| Malformed / Truncated JSON Blocks | 0 |
| Zero-Drop Invariant Passed | YES |

## Duplicates Detected (Preserved Untouched — Never Overwritten)

- `BD-HER-DHA-01-001` (Wari-Bateshwar Archaeological Site, Narsingdi): Already exists in heritage_records by research_id (BD-HER-DHA-01-001); Already exists in heritage_records by title+district (Wari-Bateshwar Archaeological Site, Narsingdi)
- `BD-HER-DHA-01-002` (Nateshwar Deul Archaeological Site, Munshiganj): Already exists in heritage_records by research_id (BD-HER-DHA-01-002); Already exists in heritage_records by title+district (Nateshwar Deul Archaeological Site, Munshiganj)
- `BD-HER-DHA-01-003` (Raja Harishchandra's Mound and Rajasan Archaeological Complex, Dhaka): Already exists in heritage_records by research_id (BD-HER-DHA-01-003); Already exists in heritage_records by title+district (Raja Harishchandra's Mound and Rajasan Archaeological Complex, Dhaka)
- `BD-HER-DHA-01-004` (Kotalipara Fort (Chandravarmankot), Gopalganj): Already exists in heritage_records by research_id (BD-HER-DHA-01-004); Already exists in heritage_records by title+district (Kotalipara Fort (Chandravarmankot), Gopalganj)
- `BD-HER-DHA-01-005` (Sonakanda Fort, Narayanganj): Already exists in heritage_records by research_id (BD-HER-DHA-01-005); Already exists in heritage_records by title+district (Sonakanda Fort, Narayanganj)
- `BD-HER-DHA-01-006` (Egarasindhur Fort Archaeological Landscape, Kishoreganj): Already exists in heritage_records by research_id (BD-HER-DHA-01-006); Already exists in heritage_records by title+district (Egarasindhur Fort Archaeological Landscape, Kishoreganj)
- `BD-HER-DHA-01-007` (Mathurapur Deul, Faridpur): Already exists in heritage_records by research_id (BD-HER-DHA-01-007); Already exists in heritage_records by title+district (Mathurapur Deul, Faridpur)
- `BD-HER-DHA-01-008` (Atiya Mosque, Tangail): Already exists in heritage_records by research_id (BD-HER-DHA-01-008); Already exists in heritage_records by title+district (Atiya Mosque, Tangail)
- `BD-HER-DHA-01-009` (Borai Bari Archaeological Site and Dholsamudra Landscape, Gazipur): Already exists in heritage_records by research_id (BD-HER-DHA-01-009); Already exists in heritage_records by title+district (Borai Bari Archaeological Site and Dholsamudra Landscape, Gazipur)
- `BD-HER-DHA-01-010` (Bangladesh National Museum — Archaeological Collection (Department of History and Classical Art), Dhaka): Already exists in heritage_records by research_id (BD-HER-DHA-01-010); Already exists in heritage_records by title+district (Bangladesh National Museum — Archaeological Collection (Department of History and Classical Art), Dhaka)

## Explicit Approval Command (Run Only After Reviewing This Preview)
```bash
node server/src/scripts/importResearchHeritage.js --batch BD-HER-DHA-01 --approve --preview-hash d88c6d6054e2080571bf72a5f6d731b214f858202eaf08509fe263b39bae3ef4
```