# Image Licensing & Attribution Audit

## 1. Existing Database `heritage_images` Audit

- The live database currently has **5** rows in `heritage_images` (for IDs 1–5: Shat Gambuj Mosque, Lalbagh Fort, Jamdani Weaving, Bogura Doi, Lalon Shah Akhra).
- All 5 use relative paths `/images/heritage/*.jpg`, **none of which exist on disk** under `client/public/images/heritage/` (all 5 are broken).
- None of those 5 rows have `original_source_url`, `author`, `license_name`, or `attribution_text` stored in the database.
- Additionally, ID 3 (`Jamdani Weaving of Sonargaon`) is linked via `destination_heritage_links` to `Sonargaon Historic City` (whose image shows Lok Shilpa Jadughar, not Jamdani weaving). Our verified inventory replaces this with `File:Weaving on the jamdani loom.jpg` (CC BY-SA 3.0), which directly depicts Jamdani weaving.

## 2. Verified Wikimedia Commons License Breakdown (60 Primary Images)

- **CC BY-SA 4.0**: 36 records
- **Public domain**: 5 records
- **CC BY-SA 3.0**: 8 records
- **CC BY 2.0**: 5 records
- **CC BY 3.0**: 4 records
- **CC BY 4.0**: 1 records
- **CC0**: 1 records

## 3. Records Requiring Special Attribution / Editorial Review

- **ID 2 (Lalbagh Fort)**, **ID 35 (Armenian Church)**, **ID 36 (Bhawal Rajbari)**, **ID 50 (Orakandi Thakurbari)**, **ID 59 (Tungipara Mausoleum)**: Public domain / PID / historical photos — attribution still recorded for provenance.
- **ID 50 (Orakandi Thakurbari)** & **ID 59 (Tungipara Mausoleum)**: The verified Public Domain Wikimedia Commons photographs are official Press Information Department (PID) / PIB event photos showing visiting dignitaries at the sites. They are genuine, verified photos of the exact sites, but architectural-only photographs could be substituted later if preferred.
- **All CC BY / CC BY-SA images**: Require visible photographer credit, license name + link, and source link on the heritage detail page (currently not supported by `heritage_images` table or `HeritageDetailContent.jsx`).
