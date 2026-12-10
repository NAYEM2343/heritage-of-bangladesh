# Heritage of Bangladesh — Dhaka Division Batch 05 Planning & Coverage Assessment

**Batch Target:** `BD-HER-DHA-05` (Planning Phase Only — No Full Research or Ingestion Executed)  
**Assessment Date:** 2026-12-10  
**Scope:** Dhaka Division (all 13 administrative districts) & live `heritage_records` / `tourist_destinations` archive  

---

## 1. Executive Summary & Current Archive Baseline

Following the authorized `Draft` import of Batch 04 (`BD-HER-DHA-04`), the live MySQL database contains:

- **`heritage_records`:** **`53`** total records
  - `Published`: **`5`** (original archive: `2` in Dhaka Division, `3` outside Dhaka Division)
  - `Draft`: **`48`** (Batches 01–04, all in Dhaka Division: Batch 01 = `10`, Batch 02 = `10`, Batch 03 = `13`, Batch 04 = `15`)
- **`destination_heritage_links`:** **`17`** total links (unchanged since Batch 03; Batch 04 was imported with `--no-link-destinations`)
- **Held Batch 02 Subjects Excluded from DB:** **`3`** (`BD-HER-DHA-02-007` Qutub Mosque, `BD-HER-DHA-02-008` Jangalbari Fort, `BD-HER-DHA-02-011` Khelaram Data Temple)

**Key Strategic Takeaway for Batch 05:**  
All 13 districts of Dhaka Division now have at least 2 live `heritage_records` entries (`50` Dhaka Division records total). However, two structural imbalances stand out:
1. **Severe Category Skew:** `48` of the `50` Dhaka Division records (`96.0%`) sit in just two categories (`landmarks`: `26`, `history`: `22`), while `culture`, `folk-music`, `traditional-food`, `geography`, `agriculture`, `fruits`, and `flowers` all sit at **`0`** in Dhaka Division.
2. **Unlinked Flagship Destinations:** `27` of `41` Dhaka Division `tourist_destinations` currently have no `destination_heritage_links` row. Eight (`8`) of those already correspond to existing Batch 03/04 `Draft` records awaiting link approval, leaving **`19` genuinely unrepresented Dhaka destinations**—including major national landmarks (`Star Mosque`, `Dhakeshwari National Temple`, `Curzon Hall`, `Central Shaheed Minar`, `Hussaini Dalan`, `Liberation War Museum`, `Sonarang Twin Temples`, `Bibi Maryam Mosque`) and natural/ecological sites (`Madhupur National Park`, `Nikli Haor`, `Bhawal National Park`).

---

## 2. District-by-District Coverage (Dhaka Division — 50 Live DB Records)

| District | Original (`Published`) | Batches 01–04 (`Draft`) | Live DB Total | Held (Batch 02) | Unlinked `tourist_destinations` (New vs. Already in DB) | Coverage Assessment |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| **Dhaka** | 1 | 6 | **7** | 1 (`02-011`) | **6 new** (`Star Mosque`, `Dhakeshwari`, `Hussaini Dalan`, `Curzon Hall`, `Liberation War Museum`, `Central Shaheed Minar`) | Highest total, yet major urban architectural, UNESCO ICH (`Mangal Shobhajatra`, `Rickshaw Painting`), and Dhamrai craft/festival gaps remain. |
| **Narayanganj** | 1 | 5 | **6** | 0 | **1 new** (`Bibi Maryam Mosque`), **1 in DB** (`Panam Nagar`) | Well covered, though `Murapara Palace` and `Bibi Maryam Mosque & Tomb` are top DoA/destination gaps. |
| **Munshiganj** | 0 | 5 | **5** | 0 | **1 new** (`Sonarang Twin Temples`), **1 in DB** (`Bikrampur Vihara`) | Strong archaeological coverage; `Sonarang Twin Temples` and `Shyamsiddhi Math` remain unrepresented DoA monuments. |
| **Faridpur** | 0 | 4 | **4** | 0 | **1 new** (`Birshreshtha Munshi Abdur Rouf Memorial Museum`), **1 in DB** (`Satair Mosque`) | Solid coverage across religious, archaeological, and literary heritage. |
| **Gazipur** | 0 | 4 | **4** | 0 | **3 new** (`Bhawal National Park`, `Gazipur Safari Park`, `Hamiduzzaman Sculpture Park`) | Historical/religious sites well covered; natural/modern sculpture gaps only. |
| **Tangail** | 0 | 4 | **4** | 0 | **2 new** (`Madhupur National Park`, `201 Dome Mosque`), **1 in DB** (`Dhanbari Nawab Palace`) | Strong candidate district for **category diversification** (`Porabari Chamcham` -> `traditional-food`; `Madhupur National Park` -> `geography`). |
| **Gopalganj** | 0 | 3 | **3** | 0 | **1 in DB** (`Tungipara Mausoleum Complex`) | Moderate count; DoA-protected `Bahaltali Old Mosque` and `Ulpur` / `Mathbari` sites remain queued. |
| **Kishoreganj** | 0 | 3 | **3** | 2 (`02-007`, `02-008`) | **3 new** (`Pagla Mosque`, `Nikli Haor`, `Shohidi Masjid`), **1 in DB** (`Guroi Shahi Mosque`) | Moderate count; `Nikli Haor`, `Pagla Mosque`, and regional `Bhatiyali` folk-music heritage offer strong thematic diversity. |
| **Madaripur** | 0 | 3 | **3** | 0 | **2 new** (`Charmuguria Eco-Park`, `Padma Bridge Wildlife Sanctuary`) | Moderate count; `Hazrat Shah Madar Dargah` and `Bandarkhola Math` remain unrepresented cultural/religious monuments. |
| **Manikganj** | 0 | 3 | **3** | 0 | **2 in DB** (`Baliati Palace`, `Machain Shahi Mosque`) | Moderate count; `Tomb of Joseph Paget` (Shivalaya, DoA) and `Teota Navaratna Math` remain unrepresented. |
| **Narsingdi** | 0 | 3 | **3** | 0 | **0 unlinked** | Moderate count; newly gazetted Raipura mosques (`Ramnagar Boro Jame Mosque`, `Baitun Noor Paratali`) queued for Phase 2. |
| **Rajbari** | 0 | 3 | **3** | 0 | **0 unlinked** | Moderate count; `Kalyandighi` and `Nalganj Dolmancha & Snanmancha` (DoA May 2026) remain queued. |
| **Shariatpur** | 0 | 2 | **2** | 0 | **0 unlinked** | **Lowest district count (`2`).** DoA protects `Char Ani Mosque` & adjacent tomb (Naria), `Kali Mandir`, and `Abashik Tol`, plus `Fatehjangpur Fort` (Naria). |

---

## 3. Category Coverage Assessment (Live `heritage_categories`)

| Category ID | Slug | Display Name | All DB (`53`) | Dhaka Division (`50`) | Share (Dhaka Div.) | Gap Priority |
| ---: | --- | --- | ---: | ---: | ---: | --- |
| `10` | `landmarks` | Landmarks | 27 | **26** | 52.0% | Saturated (add only flagship unlinked destinations / lowest-count districts) |
| `1` | `history` | History | 22 | **22** | 44.0% | Saturated (add only major missing historic landmarks / memorials) |
| `9` | `arts-and-crafts` | Arts & Crafts | 2 | **2** | 4.0% | **High** (`Rickshaw Painting`, `Dhamrai Brassware`) |
| `7` | `culture` | Culture | 0 | **0** | 0.0% | **Critical** (`Mangal Shobhajatra`, `Dhamrai Rathayatra`, `Langalbandh` pilgrimage) |
| `8` | `folk-music` | Folk Music | 1 | **0** | 0.0% | **Critical** (`Bhatiyali` / `Kabi Gan` riverine Dhaka/Kishoreganj traditions) |
| `6` | `traditional-food` | Traditional Food | 1 | **0** | 0.0% | **Critical** (`Porabari Chamcham of Tangail`) |
| `2` | `geography` | Geography | 0 | **0** | 0.0% | **High** (`Madhupur National Park`, `Nikli Haor`, `Bhawal National Park`) |
| `3` | `agriculture` | Agriculture | 0 | **0** | 0.0% | Exploratory (requires distinct documented agricultural heritage) |
| `4` | `fruits` | Fruits | 0 | **0** | 0.0% | Exploratory (requires distinct Dhaka Division GI/heritage fruit anchor) |
| `5` | `flowers` | Flowers | 0 | **0** | 0.0% | Exploratory (no verified Dhaka Division floral heritage lead yet) |

---

## 4. Existing Record Exclusion List (`56` Subjects Total)

Batch 05 **must strictly exclude** all `53` live database records (`5` Published + `48` Draft) **plus** the `3` held Batch 02 records (`56` subjects total):

### A. Original Archive (`Published`, 5 records)
1. `DB#1` — Sixty Dome Mosque (Shat Gambuj Masjid) *(Bagerhat)*
2. `DB#2` — Lalbagh Fort *(Dhaka)*
3. `DB#3` — Jamdani Weaving of Sonargaon *(Narayanganj)*
4. `DB#4` — Bogura Doi (Traditional Sweet Yogurt) *(Bogura)*
5. `DB#5` — Lalon Shah Akhra & Baul Tradition *(Kushtia)*

### B. Batch 01 (`Draft`, 10 records — `DB#18`–`DB#27`)
6. `BD-HER-DHA-01-001` — Wari-Bateshwar Archaeological Site *(Narsingdi)*
7. `BD-HER-DHA-01-002` — Nateshwar Deul Archaeological Site *(Munshiganj)*
8. `BD-HER-DHA-01-003` — Raja Harishchandra's Mound and Rajasan Archaeological Complex *(Dhaka)*
9. `BD-HER-DHA-01-004` — Kotalipara Fort (Chandravarmankot) *(Gopalganj)*
10. `BD-HER-DHA-01-005` — Sonakanda Fort *(Narayanganj)*
11. `BD-HER-DHA-01-006` — Egarasindhur Fort Archaeological Landscape *(Kishoreganj)*
12. `BD-HER-DHA-01-007` — Mathurapur Deul *(Faridpur)*
13. `BD-HER-DHA-01-008` — Atiya Mosque *(Tangail)*
14. `BD-HER-DHA-01-009` — Borai Bari Archaeological Site and Dholsamudra Landscape *(Gazipur)*
15. `BD-HER-DHA-01-010` — Bangladesh National Museum — Archaeological Collection *(Dhaka)*

### C. Batch 02 Imported (`Draft`, 10 records — `DB#28`–`DB#37`)
16. `BD-HER-DHA-02-001` — Khalia Raja Ram Temple *(Madaripur)*
17. `BD-HER-DHA-02-002` — Teota Zamindar Bari *(Manikganj)*
18. `BD-HER-DHA-02-003` — Baba Adam's Mosque and Tomb *(Munshiganj)*
19. `BD-HER-DHA-02-004` — Majlis Aulia Mosque (Pathrail Mosque) *(Faridpur)*
20. `BD-HER-DHA-02-005` — Goaldi Mosque *(Narayanganj)*
21. `BD-HER-DHA-02-006` — Hajiganj Fort (Khizirpur Fort) *(Narayanganj)*
22. `BD-HER-DHA-02-009` — Khan Mohammad Mridha Mosque *(Dhaka)*
23. `BD-HER-DHA-02-010` — Armenian Apostolic Church of the Holy Resurrection *(Dhaka)*
24. `BD-HER-DHA-02-012` — Bhawal Rajbari and Estate Complex *(Gazipur)*
25. `BD-HER-DHA-02-013` — Parulia Shahi Mosque *(Narsingdi)*

### D. Batch 02 Held Subjects (Excluded from DB, 3 records)
26. `BD-HER-DHA-02-007` — **Qutub Mosque (Kutub Shah Mosque)** *(Kishoreganj)*
27. `BD-HER-DHA-02-008` — **Jangalbari Fort** *(Kishoreganj)*
28. `BD-HER-DHA-02-011` — **Khelaram Data Temple** *(Dhaka)*

### E. Batch 03 (`Draft`, 13 records — `DB#38`–`DB#50`)
29. `BD-HER-DHA-03-001` — Dhanuka Manasha Bari (Manasha and Durga Temples) *(Shariatpur)*
30. `BD-HER-DHA-03-002` — Rudrakar Math *(Shariatpur)*
31. `BD-HER-DHA-03-003` — Tomb and Memorial Site of Mir Mosharraf Hossain (Padamdi) *(Rajbari)*
32. `BD-HER-DHA-03-004` — Traditional Saree Weaving Art of Tangail *(Tangail)*
33. `BD-HER-DHA-03-005` — Baliati Palace and Museum *(Manikganj)*
34. `BD-HER-DHA-03-006` — Idrakpur Fort *(Munshiganj)*
35. `BD-HER-DHA-03-007` — Mirkadim Bridge (Pulghata Bridge) *(Munshiganj)*
36. `BD-HER-DHA-03-008` — Raghurampur Buddhist Vihara (Vikrampura Vihara) *(Munshiganj)*
37. `BD-HER-DHA-03-009` — Panam Nagar (Panam City), Sonargaon *(Narayanganj)*
38. `BD-HER-DHA-03-010` — Tomb of Sultan Ghiyasuddin Azam Shah *(Narayanganj)*
39. `BD-HER-DHA-03-011` — Ahsan Manzil Palace and Museum *(Dhaka)*
40. `BD-HER-DHA-03-012` — Sat Gumbad Mosque (Seven-Domed Mosque) *(Dhaka)*
41. `BD-HER-DHA-03-013` — Orakandi Thakurbari (Sree Sree Hari Mandir) and the Matua Movement Seat *(Gopalganj)*

### F. Batch 04 (`Draft`, 15 records — `DB#51`–`DB#65`)
42. `BD-HER-DHA-04-001` — Nalia Jor-Bangla Temple *(Rajbari)*
43. `BD-HER-DHA-04-002` — Goalanda Ghat Historic Rail-Steamer River Port *(Rajbari)*
44. `BD-HER-DHA-04-003` — Ancestral Homestead and Tomb of Haji Shariatullah *(Madaripur)*
45. `BD-HER-DHA-04-004` — Auliapur Neelkuthi (Dunlop Indigo Factory Ruins) *(Madaripur)*
46. `BD-HER-DHA-04-005` — Satair Mosque (Satair Shahi Jame Mosque) *(Faridpur)*
47. `BD-HER-DHA-04-006` — Polli Kobi Jasimuddin Homestead and Memorial Complex *(Faridpur)*
48. `BD-HER-DHA-04-007` — St. Nicholas of Tolentino Church, Nagori *(Gazipur)*
49. `BD-HER-DHA-04-008` — Dardaria Fort (Ranir Vita Archaeological Site) *(Gazipur)*
50. `BD-HER-DHA-04-009` — Ancestral Residence and Mausoleum Complex of Bangabandhu Sheikh Mujibur Rahman, Tungipara *(Gopalganj)*
51. `BD-HER-DHA-04-010` — Bhai Girish Chandra Sen Ancestral Homestead and Museum *(Narsingdi)*
52. `BD-HER-DHA-04-011` — Dhanbari Nawab Palace (Nawab Manzil) and Shahi Mosque *(Tangail)*
53. `BD-HER-DHA-04-012` — Kadim Hamdani Mosque (Kadim Hamjani Jami Mosque) *(Tangail)*
54. `BD-HER-DHA-04-013` — Gorai Mosque (Guroi Shahi Mosque) *(Kishoreganj)*
55. `BD-HER-DHA-04-014` — Temple Complex of Poet Chandrabati and Dwija Bansidas *(Kishoreganj)*
56. `BD-HER-DHA-04-015` — Machain Shahi Jami Mosque *(Manikganj)*

---

## 5. Research Gaps

1. **Zero-Count Categories in Dhaka Division (`culture`, `folk-music`, `traditional-food`, `geography`):** All four are active live categories with zero Dhaka Division records despite clear UNESCO ICH (`Mangal Shobhajatra`, `Rickshaws and Rickshaw Painting`), Banglapedia (`Porabari Chamcham`, `Dhamrai Brassware`, `Dhamrai Rathayatra`, `Langalbandh`, `Bhatiyali`, `Kabi Gan`), and Forest/Tourism (`Madhupur National Park`, `Bhawal National Park`, `Nikli Haor`) coverage.
2. **Unlinked National Flagship Destinations:** `Star Mosque (Tara Masjid)`, `Dhakeshwari National Temple`, `Hussaini Dalan`, `Curzon Hall`, `Central Shaheed Minar`, `Liberation War Museum`, `Sonarang Twin Temples`, `Bibi Maryam Mosque`, `Pagla Mosque`, `201 Dome Mosque`, and `Birshreshtha Munshi Abdur Rouf Memorial Museum` are live `PUBLISHED` destinations with no corresponding `heritage_records` entry.
3. **Shariatpur Secondary Sourcing:** Remains the least-represented district (`2` records). DoA's August 2024 Shariatpur PDF lists `Char Ani Mosque` and its adjacent tomb in Naria, plus `Kali Mandir` and `Abashik Tol` in Sadar, while Banglapedia notes `Fateh Jangapur` (`Fatehjangpur`) union/fort in Naria; reliable non-blog second institutional/press sources are needed before inclusion.
4. **Pending Destination-Link Cleanup (Outside Batch 05 Authoring):** Eight (`8`) `tourist_destinations` already match existing Batch 03/04 `Draft` rows (`Panam Nagar` #11, `Baliati Palace` #19, `Bikrampur Vihara` #23, `Satair Mosque` #32, `Tungipara Mausoleum Complex` #38, `Guroi Shahi Mosque` #36, `Machain Shahi Mosque` #20, `Dhanbari Nawab Palace` #30) and only need link review—**not** new heritage records.

---

## 6. Proposed Batch 05 Candidates & Source Leads

### Priority Group A — Category Diversification & UNESCO / Cultural Landmarks

| # | Candidate Subject | District | Target Category | Significance & Rationale | Verified Source Leads |
| --- | --- | --- | --- | --- | --- |
| 1 | **Mangal Shobhajatra on Pahela Baishakh (Dhaka University)** | Dhaka | `culture` | UNESCO ICH (2016); iconic civic-cultural procession founded in 1989 at DU Faculty of Fine Art. Fills `culture = 0`. | UNESCO ICH (`ich.unesco.org`, 2016 dossier); Banglapedia (`Pahela Baishakh`); University of Dhaka / national press archives. |
| 2 | **Rickshaws and Rickshaw Painting in Dhaka** | Dhaka | `arts-and-crafts` | UNESCO ICH (2023); living urban artisan craft practiced by specialized *mistris* across Old and metropolitan Dhaka. | UNESCO ICH (`ich.unesco.org`, 2023 dossier); Bangladesh National Museum / Bangla Academy / credible cultural reporting. |
| 3 | **Porabari Chamcham (Traditional Sweet of Tangail)** | Tangail | `traditional-food` | Signature *chhana*-based culinary heritage of Porabari, Tangail. Fills `traditional-food = 0` in Dhaka Division. | Banglapedia (`Sweetmeats` / `Tangail Sadar Upazila`); BBS Tangail Community Report / Tangail District portal. |
| 4 | **Dhamrai Brassware and Metalcraft Tradition** | Dhaka | `arts-and-crafts` | Historic lost-wax (*cire perdue*) and hammered brass/bell-metal craft center in Dhamrai Upazila. | Banglapedia (`Dhamrai Upazila` / `Metalcraft`); BSCIC / Bangladesh National Museum craft catalogues. |
| 5 | **Dhamrai Jagannath Rathayatra Festival** | Dhaka | `culture` | Centuries-old chariot festival and month-long cultural fair in Dhamrai (historic 60-ft three-storeyed chariot burned in 1971 and rebuilt). | Banglapedia (`Rathajatra` / `Dhamrai Upazila`); credible national press archives. |
| 6 | **Madhupur National Park and Sal Forest Ecosystem** | Tangail | `geography` | Pleistocene red-soil *Sal* forest reserve (`chalas` and `baids`) home to Mande (Garo) and Koch communities; links to `tourist_destinations` #27. | Banglapedia (`Madhupur Tract` / `Madhupur Upazila`); Bangladesh Forest Department / BTB. |
| 7 | **Bhatiyali Riverine Folk Song Tradition (Kishoreganj / Haor Belt)** | Kishoreganj | `folk-music` | Iconic boatmen's downstream navigational folk-music tradition of eastern Bengal's river-haor belt. Fills `folk-music = 0` in Dhaka Division (requires explicit haor-belt scoping). | Banglapedia (`Bhatiyali` / `Folk Music`); Bangladesh Shilpakala Academy / Bangla Academy publications. |

### Priority Group B — Major Unlinked `tourist_destinations` & Under-Represented Districts

| # | Candidate Subject | District | Target Category | Significance & Rationale | Verified Source Leads |
| --- | --- | --- | --- | --- | --- |
| 8 | **Star Mosque (Tara Masjid)** | Dhaka | `landmarks` | 19th-century *chini-tikri* mosaic mosque in Armanitola; links to unlinked `tourist_destinations` #3. | Banglapedia (`Tara Masjid`); DoA Dhaka register / Archnet / Britannica. |
| 9 | **Curzon Hall, University of Dhaka** | Dhaka | `landmarks` / `history` | 1904 Indo-Saracenic landmark at DU; links to unlinked `tourist_destinations` #7. | Banglapedia (`Curzon Hall`); University of Dhaka archives / DoA / Britannica. |
| 10 | **Central Shaheed Minar** | Dhaka | `history` / `landmarks` | National monument to the 1952 Language Movement designed by Hamidur Rahman & Novera Ahmed; links to `tourist_destinations` #10. | Banglapedia (`Shaheed Minar` / `Language Movement`); Bangladesh National Museum / national archives. |
| 11 | **Sonarang Twin Temples (Jora Mandir)** | Munshiganj | `landmarks` | DoA-protected 1886 *shikhara* twin temples in Tongibari; links to `tourist_destinations` #22. | Banglapedia (`Sonarang` / `Tongibari Upazila`); DoA Munshiganj District PDF. |
| 12 | **Bibi Maryam Mosque and Tomb** | Narayanganj | `landmarks` | Shaista Khani three-domed mosque and mausoleum in Hajiganj; links to `tourist_destinations` #15. | Banglapedia (`Bibi Mariam Mosque` / `Narayanganj`); DoA Narayanganj District PDF. |
| 13 | **Murapara Palace (Murapara Zamindar Bari)** | Narayanganj | `landmarks` | DoA-protected 19th-century zamindari palace complex in Rupganj. | Banglapedia (`Rupganj Upazila` / `Murapara`); DoA Narayanganj District PDF. |
| 14 | **Shyamsiddhi Math (1836 CE)** | Munshiganj | `landmarks` | DoA-protected 19th-century monumental brick *math* in Sreenagar. | Banglapedia (`Sreenagar Upazila`); DoA Munshiganj District PDF / UNESCO Digital Library. |
| 15 | **Dhakeshwari National Temple** | Dhaka | `landmarks` | National Hindu temple of Bangladesh; links to `tourist_destinations` #4. | Banglapedia (`Dhakeshwari Temple`); DoA / national cultural records. |
| 16 | **Hussaini Dalan** | Dhaka | `landmarks` | Historic 17th-century Mughal Shia *imambara* in Old Dhaka; links to `tourist_destinations` #6. | Banglapedia (`Husaini Dalan`); DoA Dhaka District PDF / Archnet. |
| 17 | **Char Ani Mosque & Adjacent Single-Domed Tomb (Naria)** | Shariatpur | `landmarks` | DoA-protected monument in the lowest-coverage district (`2` records). *Include only if a credible 2nd non-blog source is verified.* | DoA Shariatpur District PDF (Aug 2024); Naria Upazila / Banglapedia / national press check. |
| 18 | **Hazrat Shah Madar Dargah / Bandarkhola Math** | Madaripur | `landmarks` / `history` | Major Sufi shrine (`Shah Madar`, Madaripur) or UNESCO-listed colonial *math* (`Bandarkhola`, Shibchar). | Banglapedia (`Madaripur District` / `Shibchar Upazila`); UNESCO Digital Library (`Selected Hindu Temples of Bangladesh`). |

*(Additional reserve pool confirmed in DB/DoA: `Liberation War Museum` [Dhaka, #9], `Birshreshtha Munshi Abdur Rouf Memorial Museum` [Faridpur, #33], `Nikli Haor` [Kishoreganj, #35], `Pagla Mosque` [Kishoreganj, #34], `201 Dome Mosque` [Tangail, #29], `Bhawal National Park` [Gazipur, #16], `Bara Katra` & `Khwaja Shahbaz Mosque` [Dhaka], `Tomb of Joseph Paget` [Manikganj], `Bahaltali Old Mosque` [Gopalganj].)*

---

## 7. Duplicate, Alias & Overlap Warnings

1. **Do NOT Re-Author 8 Already-Imported Unlinked Destinations:**  
   `Panam Nagar` (#11 -> `03-009`), `Baliati Palace` (#19 -> `03-005`), `Bikrampur Vihara` (#23 -> `03-008`), `Satair Mosque` (#32 -> `04-005`), `Tungipara Mausoleum Complex` (#38 -> `04-009`), `Guroi Shahi Mosque` (#36 -> `04-013`), `Machain Shahi Mosque` (#20 -> `04-015`), and `Dhanbari Nawab Palace` (#30 -> `04-011`) already exist in `heritage_records` (`Draft`).
2. **Held Batch 02 Subjects:**  
   Keep `Qutub Mosque` (Austagram, Kishoreganj), `Jangalbari Fort` (Karimganj, Kishoreganj), and `Khelaram Data Temple` (Nawabganj, Dhaka) **excluded** unless explicitly resolved in a dedicated Batch 02 correction pass.
3. **Near-Homonym & Component Overlaps:**
   - **`Gorai Mosque` (`04-013`, Nikli) vs. `Garai Mosque` (Bajitpur):** Verify whether Bajitpur's `Garai Mosque` is an independent monument or an older spelling/jurisdiction alias before any future inclusion.
   - **`Bhawal National Park` (#16) vs. `Bhawal Rajbari` (`02-012`):** Distinct subjects (protected *Sal* forest reserve vs. Joydebpur palace complex), but share the *Bhawal* name and require explicit `duplicate_search_terms` separation.
   - **`Dhamrai Brassware` vs. `Dhamrai Rathayatra`:** Keep clearly separated by category (`arts-and-crafts` craft tradition vs. `culture` annual chariot festival) or combine only if sources treat them as one inseparable complex.
   - **`Mangal Shobhajatra` vs. `Pohela Boishakh`:** Scope `Mangal Shobhajatra` specifically to the UNESCO-inscribed Dhaka University Faculty of Fine Art procession so it remains geographically anchored in Dhaka District rather than generic pan-Bengali New Year prose.
   - **`Bhatiyali` (Folk Music):** Explicitly anchor to the Kishoreganj/eastern Dhaka Division haor-riverine belt and contrast with Kushtia's `Lalon Shah Akhra & Baul Tradition` (`DB#5`).
   - **`Char Ani Mosque` & `Fatehjangpur Fort` (Shariatpur):** Verify exact union spelling (`Fateh Jangapur` in Banglapedia Dinajpur vs. Naria Upazila in Shariatpur) to avoid cross-division conflation.

---

## 8. Recommended Batch 05 Priority List (Manageable 12-Record Scope)

Recommended target for **`BD-HER-DHA-05` (`12` records)** balancing **category diversification** (`6` non-landmark/non-history records) and **unlinked flagship destinations / under-covered districts** (`6` landmark/history records):

1. `Mangal Shobhajatra on Pahela Baishakh (Dhaka University)` — **Dhaka** (`culture`)
2. `Rickshaws and Rickshaw Painting in Dhaka` — **Dhaka** (`arts-and-crafts`)
3. `Porabari Chamcham (Traditional Sweet of Tangail)` — **Tangail** (`traditional-food`)
4. `Dhamrai Brassware and Metalcraft Tradition` — **Dhaka** (`arts-and-crafts`)
5. `Madhupur National Park and Sal Forest Ecosystem` — **Tangail** (`geography` -> destination `#27`)
6. `Bhatiyali Riverine Folk Song Tradition (Haor Belt)` — **Kishoreganj** (`folk-music`) *(or `Dhamrai Jagannath Rathayatra` -> `culture` if haor-specific dual sourcing is thin)*
7. `Star Mosque (Tara Masjid)` — **Dhaka** (`landmarks` -> destination `#3`)
8. `Curzon Hall, University of Dhaka` — **Dhaka** (`landmarks` -> destination `#7`)
9. `Central Shaheed Minar` — **Dhaka** (`history` -> destination `#10`)
10. `Sonarang Twin Temples (Jora Mandir)` — **Munshiganj** (`landmarks` -> destination `#22`)
11. `Bibi Maryam Mosque and Tomb` — **Narayanganj** (`landmarks` -> destination `#15`)
12. `Char Ani Mosque and Adjacent Tomb (Naria)` *(if 2nd non-blog source verified)* **OR** `Murapara Palace` / `Shyamsiddhi Math` — **Shariatpur / Narayanganj / Munshiganj** (`landmarks`)

**Note on Category Rule Alignment Before Batch 05 Ingestion:**  
When Batch 05 is eventually researched, verify how `resolveHeritageCategorySlug` in [importResearchHeritage.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/server/src/scripts/importResearchHeritage.js) classifies `Mangal Shobhajatra` (`culture`), `Porabari Chamcham` (`traditional-food`), `Bhatiyali` (`folk-music`), and `Madhupur National Park` (`geography`), since keyword rule order places `traditional-food`, `folk-music`, `arts-and-crafts`, and `geography` ahead of `landmarks`, `history`, and `culture`.
