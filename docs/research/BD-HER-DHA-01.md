# BD-HER-DHA-01 — Dhaka Division Heritage Research (Part 01)

## A. Assignment Overview

**Assignment ID:** `BD-HER-DHA-01` (Part 01)

**Division:** Dhaka Division (all 13 administrative districts surveyed)

**Research Scope:** Documented archaeological remains, ancient fortified settlements, systematic excavation sites, ancient artifact corpora, national archaeological collections, and archaeologically attested historic landscapes across Dhaka Division.

**Target & Output:** 10 genuinely distinct, independently cross-sourced archaeological records (`BD-HER-DHA-01-001` through `BD-HER-DHA-01-010`) spanning 9 districts, supplemented by an exhaustive 13-district coverage matrix identifying documented sites across the remaining 4 districts for targeted Phase 02 archival follow-up.

Dhaka Division occupies the hydrologically dynamic confluence of the Old Brahmaputra, Padma, Meghna, Dhaleshwari, Shitalakhya, Turag, and Bangshi river systems. Rather than an archaeologically uniform plain, the division encompasses distinct geomorphological zones—most notably the Pleistocene red-soil terraces of the Madhupur Tract (preserving early historic and early medieval settlements such as Wari-Bateshwar, Savar, and Borai Bari) and the active alluvial delta of historical Vanga and Vikrampura (preserving excavated monastic complexes such as Nateshwar Deul, ancient earthen fortifications like Kotalipara, and Sultanate-to-Mughal riverine monuments).

Across all records in [`heritage_dhaka_part01.json`](../../database/seed/heritage_dhaka_part01.json), verified archaeological and epigraphic evidence is explicitly separated from scholarly hypotheses (such as identifying Wari-Bateshwar with Ptolemy's *Souanagoura*) and local oral traditions (such as competing foundation legends for Mathurapur Deul and Raja Harishchandra's Savar kingdom). Unverified fields—including unattested coordinates, construction dates, and visitor access policies—are explicitly recorded as `null`.

---

## B. District Coverage Matrix

Every district in Dhaka Division was examined against the Department of Archaeology (DoA) protected monuments list, UNESCO World Heritage Tentative Lists, UNESCO Digital Library, Banglapedia, and academic field reports.

| District | Records in Part 01 | Research ID(s) | Key Documented Archaeological / Protected Sites Identified | Part 01 Coverage Status & Notes |
| --- | --- | --- | --- | --- |
| **Dhaka** | 2 | `BD-HER-DHA-01-003`, `BD-HER-DHA-01-010` | Raja Harishchandra's Mound & Rajasan (Savar); Bangladesh National Museum Collection (Shahbag); Lalbagh Fort, Bara Katra, Choto Katra, Sat Gumbad Mosque, Khan Mohammad Mridha Mosque, Jinjira Palace, Khelaram Data Temple (Nawabganj) | Covered via non-metropolitan Savar excavation complex + national archaeological repository; Old Dhaka Mughal monuments deferred to Architectural/Mughal part. |
| **Faridpur** | 1 | `BD-HER-DHA-01-007` | Mathurapur Deul (Madhukhali); Majlis Aulia / Pathrail Mosque (Bhanga) | Covered via Mathurapur Deul; Pathrail Majlis Aulia Mosque prioritized for Part 02. |
| **Gazipur** | 1 | `BD-HER-DHA-01-009` | Borai Bari Archaeological Site & Dholsamudra relics (Kaliakoir); Dardaria Fort (Kapasia); Karnapur & Dorikhojakhani ancient brick/stone remains (Sreepur) | Covered via DoA-protected Borai Bari site; Dardaria Fort and newly surveyed Sreepur ruins flagged for follow-up. |
| **Gopalganj** | 1 | `BD-HER-DHA-01-004` | Kotalipara Fort / Chandravarmankot (Kotalipara); Bahaltali Old Mosque (Kotalipara, DoA protected) | Covered via Kotalipara Fort; Bahaltali Old Mosque deferred for independent secondary sourcing. |
| **Kishoreganj** | 1 | `BD-HER-DHA-01-006` | Egarasindhur Fort landscape with Sadi Mosque & Shah Muhammad Mosque (Pakundia); Jangalbari Fort of Isa Khan (Karimganj); Qutub Mosque (Austagram), Garai Mosque (Bajitpur), Temple of Chandrabati | Covered via Egarasindhur Fort landscape; Jangalbari Fort and Austagram/Bajitpur mosques deferred to Part 02. |
| **Madaripur** | 0 | — | Khalia Rajaram Temple (Rajoir, DoA protected); Annapurna Mandir (Rajoir) | **Documented heritage confirmed; deferred to Part 02.** Only brief upazila-level gazetteer entries and DoA listing were verified online; independent architectural/archaeological monograph sourcing required before database entry. |
| **Manikganj** | 0 | — | Machain Shahi Jami Mosque (Harirampur, DoA protected); Baliati Palace (Saturia, DoA protected); Tomb of Joseph Paget (Shivalaya, DoA protected) | **Documented heritage confirmed; deferred to Part 02.** Upazila jurisdiction discrepancy on Machain Mosque (Harirampur in DoA vs. Shivalaya in Banglapedia) requires primary archival reconciliation before record creation. |
| **Munshiganj** | 1 | `BD-HER-DHA-01-002` | Nateshwar Deul (Tongibari); Raghurampur / Vikrampura Buddhist Vihara (Rampal); Idrakpur Fort; Baba Adam Mosque, Sonarong Temple, Harish Chandra Dighi, Mirkadim Bridge | Covered via Nateshwar Deul; Raghurampur Vihara and Idrakpur Fort reserved as distinct Phase 02 records to avoid Munshiganj over-concentration. |
| **Narayanganj** | 1 | `BD-HER-DHA-01-005` | Sonakanda Fort (Bandar); Hajiganj Fort (Sadar); Sonargaon archaeological cluster (Goaldi Mosque, Mausoleum of Ghiyasuddin Azam Shah, Panam City, Choto Sardar Bari, Gazir Mound, Bandar Shahi Mosque, Tomb of Haji Baba Saleh) | Covered via UNESCO Tentative List Sonakanda Fort; broader Sonargaon medieval capital sites and Hajiganj Fort queued for dedicated records. |
| **Narsingdi** | 1 | `BD-HER-DHA-01-001` | Wari-Bateshwar Archaeological Site (Asam Rajar Garh & Paritakto Vita, Belabo); Parulia Shahi Mosque (Palash, DoA protected) | Covered via Wari-Bateshwar flagship Early Historic urban excavation record. |
| **Rajbari** | 0 | — | Nalia Jor-Bangla / Govinda Temple (Baliakandi, recorded in UNESCO Digital Library under historical Faridpur); Kalyan Dighi (Rajdharpur) | **Documented heritage confirmed; deferred to Part 02.** Post-1984 district separation from Faridpur causes historical records to appear under Faridpur archives; requires targeted primary conservation & field verification. |
| **Shariatpur** | 0 | — | Char Ani Mosque & adjacent single-domed tomb (Naria, DoA protected); Manasha Temple & Durga Temple (Sadar, DoA protected); South Baluchar Mosque & Bilaskhan Mosque (Sadar); historic South Vikrampura riverine tract | **Documented heritage confirmed; deferred to Part 02.** Limited digitized archaeological scholarship beyond DoA listing and Banglapedia upazila survey; river erosion of South Vikrampura requires dedicated survey documentation. |
| **Tangail** | 1 | `BD-HER-DHA-01-008` | Atiya Mosque (Delduar, DoA protected); Kadim Hamdani Mosque (Kalihati, DoA protected) | Covered via Atiya Mosque; Kadim Hamdani Mosque queued for Part 02. |

---

## C. Structured Research Records

The machine-readable JSON array of all 10 records (`BD-HER-DHA-01-001` through `BD-HER-DHA-01-010`) is stored in [`database/seed/heritage_dhaka_part01.json`](../../database/seed/heritage_dhaka_part01.json).

---

## D. Source Bibliography

### 1. Government & Intergovernmental Repositories

1. **Department of Archaeology, Government of the People's Republic of Bangladesh.** *প্রত্নস্থলের তালিকা (List of Protected Archaeological Sites).* Direct URL: <https://archaeology.gov.bd/pages/static-pages/6922e09f933eb65569e27e3e>.
2. **Department of Archaeology, Government of the People's Republic of Bangladesh.** *Antiquities Act (1968).* Direct URL: <https://archaeology.gov.bd/pages/static-pages/6922de72933eb65569e1aac6>.
3. **Bangladesh National Museum, Ministry of Cultural Affairs.** *Official Portal.* Direct URL: <https://bangladeshmuseum.gov.bd/>.
4. **Bangladesh National Museum, Ministry of Cultural Affairs.** *জাদুঘর পরিদর্শনের সময়সূচি ও প্রবেশমূল্য (Visiting Hours and Entry Fees).* Updated 7 December 2026. Direct URL: <https://bangladeshmuseum.gov.bd/pages/static-pages/6922db90933eb65569e0ae64>.
5. **UNESCO World Heritage Centre.** *Mughal Forts on Fluvial Terrains in Dhaka (Tentative List Ref. 6675).* Direct URL: <https://whc.unesco.org/en/tentativelists/6675/>.
6. **UNESCO World Heritage Centre.** *Archaeological Sites on the Deltaic Landscape of Bangladesh (Tentative List Ref. 6669).* Direct URL: <https://whc.unesco.org/en/tentativelists/6669/>.
7. **UNESCO Digital Library.** *Selected Hindu Temples of Bangladesh.* Direct URL: <https://unesdoc.unesco.org/ark:/48223/pf0000142545>.
8. **Japan International Cooperation Agency (JICA) & Dhaka Transport Coordination Authority (DTCA).** *The Project on the Revision and Updating of the Strategic Transport Plan for Dhaka (Section 5: Organization and Institutions, citing Department of Archaeology).* Direct URL: <https://openjicareport.jica.go.jp/pdf/12268272_02.pdf>.

### 2. National Encyclopedia (Banglapedia — Asiatic Society of Bangladesh)

9. *Wari-Bateshwar.* Updated 18 June 2021. <https://en.banglapedia.org/index.php/Wari-Bateshwar>.
10. *Savar Upazila.* Updated 25 October 2023. <https://en.banglapedia.org/index.php/Savar_Upazila>.
11. *Kotalipara.* Updated 18 June 2021. <https://en.banglapedia.org/index.php/Kotalipara>.
12. *Sonargaon.* Updated 18 June 2021. <https://en.banglapedia.org/index.php/Sonargaon>.
13. *Egarasindhur Fort.* Updated 18 June 2021. <https://en.banglapedia.org/index.php?title=Egarasindhur_Fort>.
14. *Shatgumbad Mosque.* Updated 18 June 2021. <https://en.banglapedia.org/index.php/Shatgumbad_Mosque>.
15. *Kodla Matha.* Updated 18 June 2021. <https://en.banglapedia.org/index.php/Kodla_Matha>.
16. *Department of Archaeology.* Updated 22 September 2021. <https://en.banglapedia.org/index.php/Department_of_Archaeology>.
17. *Atiya Mosque.* Updated 18 June 2021. <https://en.banglapedia.org/index.php?title=Atiya_Mosque>.
18. *Bangladesh National Museum.* Updated 18 June 2021. <https://en.banglapedia.org/index.php/Bangladesh_National_Museum>.
19. *Kaliakair Upazila.* Updated 26 October 2023. <https://en.banglapedia.org/index.php/Kaliakair_Upazila>.
20. *Gazipur District*, *Karimganj Upazila*, *Majlis Aulia Mosque*, *Rajoir Upazila*, *Shivalaya Upazila*, *Shariatpur Sadar Upazila* (consulted for District Coverage Matrix): <https://en.banglapedia.org/index.php/Gazipur_District>, <https://en.banglapedia.org/index.php/Karimganj_Upazila>, <https://en.banglapedia.org/index.php/Majlis_Aulia_Mosque>, <https://en.banglapedia.org/index.php/Rajoir_Upazila>, <https://en.banglapedia.org/index.php/Shivalaya_Upazila>, <https://en.banglapedia.org/index.php/Shariatpur_Sadar_Upazila>.

### 3. Academic Publications & Field Reports

21. **Rahman, Sufi Mostafizur, Habibulla Pathan, Mizanur Rahman, Shamima Akhter, & Morshed Rayhan.** *Wari-Bateshwar.* Via ResearchGate: <https://www.researchgate.net/publication/352694515_Wari-Bateshwar>.
22. **Rashti, Mahisun Binte Wahab (Department of Archaeology, Jahangirnagar University).** *Report on the Archaeological Survey and Excavation in Bikrampur Region (Course 413 Field Report).* 23 December 2023. Via ResearchGate: <https://www.researchgate.net/publication/376758760_Report_on_the_Archaeological_Survey_and_Excavation_in_Bikrampur_Region>.
23. **Roshni, Nusrat Jahan (Department of Archaeology, Comilla University).** *An Exploratory Archaeological Investigation of the Kotalipara Region: A Preliminary Study.* Fieldwork February 2022; uploaded 24 August 2025 (DOI: 10.5281/zenodo.16934005). Via ResearchGate: <https://www.researchgate.net/publication/394889111_An_Exploratory_Archaeological_Investigation_of_the_Kotalipara_Region_A_Preliminary_Study>.
24. **SAARC Cultural Centre.** *SAARC Culture Journal, Vol. 10 (2024).* Via Scribd: <https://www.scribd.com/document/835547674/SAARC-Culture-Journal-Vol-10-2024>.
25. **ResearchGate Field Study (Kaliakoir).** *Prospect of an Ecosophic Projects for Gram-Bangla's Transformation in an Emerging Urban: Reflections on Compact Townships.* 22 February 2025. <https://www.researchgate.net/publication/332750302_Prospect_of_an_Ecosophic_Projects_for_Gram-Bangla's_Transformation_in_an_Emerging_Urban_Reflections_on_Compact_Townships>.

### 4. Contemporary Condition & Field Reporting (National Press)

26. **The Daily Star.** *16 Buddhist stupas found at Nateshwar.* 30 January 2016. <https://www.thedailystar.net/backpage/16-buddhist-stupas-found-nateshwar-209926>.
27. **The Daily Star.** *Nateshwar can be world heritage site.* 5 January 2018. <https://www.thedailystar.net/city/nateshwar-can-be-world-heritage-site-1515700>.
28. **The Daily Star.** *Remnants of a Buddhist civilisation in Nateshwar.* 24 April 2019. <https://www.thedailystar.net/city/news/discovering-our-heritage-nateshwar-1734478>.
29. **The Daily Star (Rezaul Karim).** *Mathurapur Deul: Historic structure in desperate need of attention.* 4 July 2008. <https://www.thedailystar.net/news-detail-44293>.
30. **The Daily Star (S. Suzid Kumar Das).** *Mathurapur Deul crumbles in neglect.* 3 June 2026. <https://www.thedailystar.net/news/bangladesh/news/mathurapur-deul-crumbles-neglect-4189241>.
31. **The Daily Star.** *How Atia village keeps a 400-year-old mosque alive.* 16 February 2026. <https://www.thedailystar.net/life-living/news/how-atia-village-keeps-400-year-old-mosque-alive-4107536>.
32. **Prothom Alo (Sadek Mridha).** *Two Gazipur villages rich with century-old history (Karnapur & Dorikhojakhani, Sreepur).* 20 February 2024. <https://en.prothomalo.com/bangladesh/local-news/lej1ljfpx2> (consulted for Gazipur missing research areas).

---

## E. Duplicate Warnings

* **Wari-Bateshwar Sub-Sites (`BD-HER-DHA-01-001`):** DoA lists `Asam Rajar Garh (Botashwar)` and `Paritakto Vita (Wari)` as two separate table rows in Belabo Upazila. They have been **consolidated into one parent archaeological landscape record** (`BD-HER-DHA-01-001`) to prevent artificial record inflation. Future imports should treat `Asom Razar Garh`, `Paritakto Vita`, and `Mandirbhita` as child features rather than duplicate root records.
* **Nateshwar Deul vs. Raghurampur Buddhist Vihara (Munshiganj):** Both lie within historic Vikrampura and were excavated under Prof. Sufi Mostafizur Rahman and the Agrasar Vikrampur Foundation. However, **Nateshwar Deul** (`BD-HER-DHA-01-002`, Tongibari Upazila) and **Raghurampur / Vikrampura Vihara** (Rampal Union, Munshiganj Sadar Upazila) are spatially distinct sites and must NOT be merged—nor should generic "Vikrampura Vihara" entries duplicate Nateshwar.
* **Savar Harishchandra Complex (`BD-HER-DHA-01-003`):** DoA separately lists `Building of Raja Harish Chandra`, `Buruj of Raja Harish Chandra`, and `Rajashan` in Savar. These have been **unified into one archaeological complex record** (`BD-HER-DHA-01-003`) to avoid splitting closely linked mounds into three thin entries.
* **Egarasindhur Fort vs. Standing Mosques (`BD-HER-DHA-01-006`):** DoA separately lists `Sadi Mosque`, `Shah Mohammad Mosque`, and `The Mosque of Aurangazeb` in Pakundia. `BD-HER-DHA-01-006` captures the overarching Egarasindhur archaeological landscape; if dedicated architectural records are later authored for Sadi Mosque (1652) or Shah Muhammad Mosque (1680), they should be explicitly linked via parent-child relations rather than duplicating the fort history.
* **Sonakanda Fort vs. UNESCO Serial Nomination (`BD-HER-DHA-01-005`):** UNESCO Tentative List #6675 groups **Sonakanda Fort**, **Hajiganj Fort**, **Idrakpur Fort**, and **Lalbagh Fort** under one serial dossier. `BD-HER-DHA-01-005` isolates Sonakanda Fort as a discrete site; do not import the serial title as a fifth duplicate monument.
* **Administrative Boundary Duplicates (Rajbari / Pre-1984 Faridpur):** Older UNESCO and archival publications list `Nalia Jor-Bangla / Govinda Temple` under `Baliakandi, Faridpur`. Because Baliakandi has belonged to **Rajbari District** since 1984, database curators must screen historical Faridpur lists to prevent dual Faridpur/Rajbari entries.
* **Existing `tourist_destinations` Overlap (Repository Cross-Check):** Four sites in Part 01 already exist in `database/seed/destinations_dataset.json` (and live `tourist_destinations`) with `heritage_record_id: null`: `Wari-Bateshwar Archaeological Site` (`wari-bateshwar-archaeological-site`), `Nateshwar Deul Archaeological Site` (`nateshwar-deul-archaeological-site`), `Atia Mosque` (`atia-mosque`), and `Bangladesh National Museum` (`bangladesh-national-museum`). They can be linked to the imported `heritage_records` rows via `destination_heritage_links` rather than creating duplicate destination entries.

---

## F. Unverified Claims & Historical Discrepancies

* **Wari-Bateshwar as Ptolemy's *Souanagoura* (`BD-HER-DHA-01-001`):** Proposed by Dilip Kumar Chakrabarti and endorsed by excavators based on trade artifacts, but unconfirmed by any in situ epigraphic mention.
* **Atisha Dipankara's Direct Residence at Nateshwar (`BD-HER-DHA-01-002`):** Popular media frequently links Nateshwar directly to Atisha Dipankara's house or monastery; while Vikrampura is historically accepted as his birthplace region, no verified epigraphy connects a specific Nateshwar structure directly to him.
* **Shombhog Kingdom & 1990–1991 Savar Artifact Inventories (`BD-HER-DHA-01-003`):** Regional tradition names a 7th–8th century Raja Harishchandra of the Shombhog Kingdom, and secondary summaries cite 1918 Bhattasali digs and 1990–1991 DoA excavations yielding bronze Mahayana sculptures and imitation Gupta coins. Primary DoA Savar excavation publications were not directly accessible online and remain flagged for physical archive verification.
* **Chandravarman Attribution at Kotalipara (`BD-HER-DHA-01-004`):** Linking Chandravarmankot directly to King Chandravarman (4th century CE) versus 6th-century Vanga kings (Gopachandra, Dharmaditya, Samacharadeva) remains an unresolved scholarly debate pending stratigraphic excavation.
* **Mathurapur Deul Origin, Function & Height (`BD-HER-DHA-01-007`):** Four incompatible origin accounts (Man Singh, Sangram Singh, King Satrajit, King Mathura Mohan) circulate without epigraphic proof; no cult image confirms temple liturgy; and reported height differs between 21.2 m (2026) and ~80 ft (2008).
* **Atiya Mosque Construction Year (`BD-HER-DHA-01-008`):** Widely dated to 1609 CE, whereas an inscription reading cited in secondary summaries gives 1610–1611 CE. Primary epigraphic verification of the inscription in BNM is recommended.
* **Machain Shahi Jami Mosque Jurisdiction (Manikganj — Deferred):** DoA lists Machain Shahi Jami Mosque under **Harirampur Upazila**, whereas Banglapedia's **Shivalaya Upazila** entry also lists Machain Mosque and the tomb of Shah Rustam. Excluded from Part 01 JSON pending gazetteer boundary reconciliation.

---

## G. Missing Research Areas (Priorities for Dhaka Division Part 02)

1. **Under-Documented Districts Requiring Primary/Archival Field Verification:**
   * **Madaripur:** Architectural and archaeological documentation of **Khalia Rajaram Temple** (Rajoir, DoA protected) and regional medieval dighis/settlement mounds.
   * **Manikganj:** Primary gazette notification reconciliation for **Machain Shahi Jami Mosque** (Harirampur/Shivalaya) and architectural/collection documentation of **Baliati Palace** (Saturia).
   * **Rajbari:** Field verification of **Nalia Jor-Bangla / Govinda Temple** (Baliakandi, historically catalogued under Faridpur in UNESCO records) and **Kalyan Dighi** (Rajdharpur).
   * **Shariatpur:** Archaeological survey of **Char Ani Mosque** and its adjacent single-domed tomb (Naria, DoA protected), **Manasha and Durga Temples** (Sadar, DoA protected), and river-eroded settlement remnants of **South Vikrampura** (Naria/Zajira).

2. **Additional High-Priority Archaeological Sites in Already-Covered Districts:**
   * **Munshiganj:** **Raghurampur Buddhist Vihara** (Rampal), **Idrakpur Fort** (UNESCO Tentative List #6675), **Baba Adam Mosque**, and **Harish Chandra Dighi**.
   * **Narayanganj:** **Sonargaon** medieval capital sites (Goaldi Mosque, Mausoleum of Ghiyasuddin Azam Shah, Gazir Mound, Panam City, Bandar Shahi Mosque) and **Hajiganj Fort** (UNESCO #6675).
   * **Gazipur:** **Dardaria Fort** (Kapasia) and the threatened ancient brick/carved-stone ruins surveyed in February 2024 at **Karnapur and Dorikhojakhani** (Sreepur).
   * **Faridpur & Kishoreganj:** **Majlis Aulia Mosque** at Pathrail (Bhanga, Faridpur) and **Jangalbari Fort** of Isa Khan (Karimganj, Kishoreganj).

3. **Geospatial & Print-Archive Gaps:** Authoritative GPS coordinates are absent from open government tables for 9 of the 10 records (only UNESCO #6675 supplied verified coordinates for Sonakanda Fort). Print-only DoA excavation reports (*Bangladesh Archaeology* journal series) and BNM accession catalogues are needed to raise medium-confidence sites (`BD-HER-DHA-01-003`, `BD-HER-DHA-01-009`) to high confidence.

---

## H. Research Statistics

| Metric | Count / Value | Notes |
| --- | --- | --- |
| **Target Record Range** | 8–12 | Met strictly without fabrication |
| **Total JSON Records Produced** | 10 | `BD-HER-DHA-01-001` through `BD-HER-DHA-01-010` |
| **Total Districts in Dhaka Division** | 13 | All 13 researched and logged in Section B |
| **Districts with JSON Records in Part 01** | 9 / 13 (69.2%) | Dhaka (2), Faridpur (1), Gazipur (1), Gopalganj (1), Kishoreganj (1), Munshiganj (1), Narayanganj (1), Narsingdi (1), Tangail (1) |
| **Districts Deferred to Part 02 (Documented Heritage Confirmed)** | 4 / 13 (30.8%) | Madaripur, Manikganj, Rajbari, Shariatpur |
| **Records with 2+ Independent Sources** | 10 / 10 (100%) | 100% meet or exceed dual-source standard (range: 2–4 sources per record; mean: 3.1 sources/record) |
| **Records Relying on Wikipedia** | 0 / 10 (0%) | Zero Wikipedia citations used in JSON records |
| **Confidence Breakdown** | 8 High, 2 Medium, 0 Low | Medium: `BD-HER-DHA-01-003` (Savar), `BD-HER-DHA-01-009` (Borai Bari) due to un-digitized primary DoA excavation reports |
| **Verification Status** | 10 `needs_review` | Ready for human curatorial review prior to import |
| **Records with Verified Coordinates** | 1 / 10 (10%) | `BD-HER-DHA-01-005` (Sonakanda Fort via UNESCO #6675); remaining 9 set to `null` |
| **Records with Verified Visitor Info** | 2 / 10 (20%) | `BD-HER-DHA-01-010` (BNM official Dec 2026 hours/tariffs), `BD-HER-DHA-01-008` (active mosque access notes); remaining 8 set to `null` |
