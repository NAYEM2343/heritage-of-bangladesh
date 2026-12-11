# Heritage Image Verification Report

- **Generated At:** 2026-12-10T14:15:01.192Z
- **Scope:** All 72 Published records in `heritage_records` (Original Archive + Batches 01–06)

## Batch Coverage Summary

| Batch | Total Published | Verified | Alternative Verified | Image Not Found |
|---|---:|---:|---:|---:|
| `ORIGINAL` | 5 | 5 | 4 | 0 |
| `BD-HER-DHA-01` | 10 | 7 | 7 | 3 |
| `BD-HER-DHA-02` | 10 | 10 | 10 | 0 |
| `BD-HER-DHA-03` | 13 | 12 | 11 | 1 |
| `BD-HER-DHA-04` | 15 | 10 | 8 | 5 |
| `BD-HER-DHA-05` | 12 | 12 | 12 | 0 |
| `BD-HER-DHA-06` | 7 | 4 | 4 | 3 |
| **Total** | **72** | **60** | **56** | **12** |

## Verification Methodology

1. Queried live `heritage_records`, `heritage_images`, `destination_heritage_links`, and `destination_image_attributions` in MySQL (read-only).
2. Queried the Wikimedia Commons MediaWiki API (`action=query&prop=imageinfo&iiprop=url|mime|size|extmetadata`) for exact-subject photographs.
3. Manually curated candidates to reject off-topic, generic-district, or non-photographic matches.
4. Verified every selected `direct_image_url` via HTTP `HEAD` to confirm `200 OK` and `image/*` MIME type.
5. Documented `source_page_url`, `photographer`, `license`, `license_url`, and `attribution` for all 60 verified records.
