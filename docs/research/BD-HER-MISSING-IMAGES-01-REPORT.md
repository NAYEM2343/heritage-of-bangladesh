# Missing Heritage Photography Report (`BD-HER-MISSING-IMAGES-01`)

**Date:** 2026-12-15  
**Scope:** Audited all **160 Published** heritage records in MySQL, searched Wikimedia Commons for missing photographs, visually verified candidate thumbnails, and attached **12** verified external Wikimedia Commons images with full attribution.

---

## 1. Summary Counts

| Metric | Count | Notes |
|---|---:|---|
| **Total Published records audited** | **160** | All 160 remain `Published` (untouched) |
| **Records with valid images BEFORE operation** | **124** | `60` local (`/images/heritage/*`) + `64` external Wikimedia Commons (`0` invalid) |
| **Records missing images BEFORE operation** | **36** | `12` from earlier Dhaka batches + `24` from `BD-HER-NAT-01` |
| **New verified images attached** | **12** | Visually verified + HTTP `200 image/jpeg` + full attribution in `heritage_image_attributions` |
| **Records with valid images AFTER operation** | **136** | `60` local + `76` external Wikimedia Commons |
| **Records still missing images AFTER operation** | **24** | Left without image (`MediaPlaceholder` fallback retained) |

---

## 2. Newly Attached Verified Images (12 Records)

All 12 images were visually verified via `500px` preview inspection and confirmed `HTTP 200 image/jpeg` on their `1280px` external URLs:

| ID | Title | Author | License | HTTP Check | Source Page |
|---:|---|---|---|---|---|
| **100** | Hail Haor & Baikka Beel Sanctuary | Hasan Iqbal from Stockholm, Sweden | `CC BY 2.0` | `200 image/jpeg` | [Sunset at Baikka Beel](https://commons.wikimedia.org/wiki/File:Sunset_at_Baikka_Beel_(8494903058).jpg) |
| **108** | Pan Boroj (Shaded Betel Leaf Cultivation) | AbuSayeed | `CC BY-SA 4.0` | `200 image/jpeg` | [Traditional betel leaf collection](https://commons.wikimedia.org/wiki/File:Traditional_betel_leaf_collection.jpg) |
| **111** | Gadkhali Commercial Floriculture Belt | Muhammad Amdad Hossain | `CC BY-SA 4.0` | `200 image/jpeg` | [Harvesting Marigold Flowers](https://commons.wikimedia.org/wiki/File:Harvesting_Marigold_Flowers.jpg) |
| **124** | Haribhanga Mango of Rangpur | Nasif05 | `CC BY-SA 4.0` | `200 image/jpeg` | [Haribhanga Mango](https://commons.wikimedia.org/wiki/File:Haribhanga_Mango.jpg) |
| **127** | Madhupur Pineapple (Giant Kew & Honey Queen) | Nahid Sultan | `CC BY-SA 4.0` | `200 image/jpeg` | [Jalchatra pineapple market (2)](https://commons.wikimedia.org/wiki/File:Jalchatra_pineapple_market_(2).jpg) |
| **128** | Swarupkathi Guava (Peyara) | Forest and Kim Starr | `CC BY 3.0 us` | `200 image/jpeg` | [Psidium guajava fruit](https://commons.wikimedia.org/wiki/File:Starr-130201-1656-Psidium_guajava-fruit-Hawea_Pl_Olinda-Maui_(24578485973).jpg) |
| **131** | Barishal Amra (Hog Plum) | M108t | `CC BY 4.0` | `200 image/jpeg` | [Spondias dulcis fruit](https://commons.wikimedia.org/wiki/File:Spondias_dulcis_fruit_in_Tropical_Dream_Center,_Okinawa.jpg) |
| **135** | Kamranga (Starfruit) | SMasters | `CC BY-SA 3.0` | `200 image/jpeg` | [Carambola Starfruit](https://commons.wikimedia.org/wiki/File:Carambola_Starfruit.jpg) |
| **141** | Shapla (White Water Lily) — National Flower | Athira Saji | `CC BY 4.0` | `200 image/jpeg` | [Nymphaea nouchali Aquatic Elagance](https://commons.wikimedia.org/wiki/File:Nymphaea_nouchali_Aquatic_Elagance.jpg) |
| **155** | Sonalu (Golden Shower Tree) | Challiyan at Malayalam Wikipedia | `CC BY-SA 3.0` | `200 image/jpeg` | [Cassia fistula](https://commons.wikimedia.org/wiki/File:Cassia_fistula.JPG) |
| **163** | Dhamail Folk Song & Circle Dance Tradition | SAYED MEHBUB RAHMAN SOHEL | `CC BY-SA 4.0` | `200 image/jpeg` | [Radharaman](https://commons.wikimedia.org/wiki/File:Radharaman.jpeg) |
| **169** | Manipuri Handloom Weaving of Maulvibazar | Hodson, T. C. (Thomas Callan) | `Public domain` | `200 image/jpeg` | [MEITEI GIRL WEAVING](https://commons.wikimedia.org/wiki/File:MEITEI_GIRL_WEAVING.jpg) |

---

## 3. Records Still Missing Photographs (24 Records)

No verified, openly licensed, subject-accurate photograph was available on Wikimedia Commons (rejected candidates included off-topic subjects such as a boat race for Chanda Beel, a 13th-century Chinese silk painting for Rajshahi sericulture, *Bixa orellana* for Lotkon, and kabab for Bhatiali). These 24 records retain `primary_image_url: null` and display `MediaPlaceholder`:

- **Earlier Dhaka batches (12):** `19` (Nateshwar Deul), `21` (Kotalipara Fort), `26` (Borai Bari), `40` (Mir Mosharraf Hossain Tomb), `51` (Nalia Jor-Bangla Temple), `53` (Haji Shariatullah Homestead), `54` (Auliapur Neelkuthi), `57` (St. Nicholas Church, Nagori), `58` (Dardaria Fort), `81` (Chanda Beel), `83` (Austagram Artisanal Cheese), `84` (Hazari Gur of Jhitka).
- **Batch `BD-HER-NAT-01` (12):** `102` (Jhum Cultivation), `109` (Sorjan Farming), `112` (Rajshahi Sericulture), `115` (Char Land Winter Crops), `121` (Fazli Mango), `122` (Langra Mango), `130` (Lotkon), `138` (Chalta), `162` (Bhatiali), `167` (Shital Pati of Sylhet), `170` (Natore Kacha Golla), `172` (Sylheti Shatkora Cuisine).

---

## 4. Frontend Delivery, Tests & Build Verification

- **Frontend responsive delivery:** [responsiveImage.js](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/utils/responsiveImage.js) generates `500w` and `1280w` `srcSet` for all external Wikimedia Commons `/thumb/.../1280px-...` URLs across [ExploreHeritageCard.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/explore/ExploreHeritageCard.jsx), [HeritageArchiveSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/home/HeritageArchiveSection.jsx), [DivisionHeritageSection.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/division/DivisionHeritageSection.jsx), and [HeritageDetailContent.jsx](file:///c:/MAIN_DRIVE/B/heritage-of-bangladesh/client/src/components/heritage/HeritageDetailContent.jsx), with `loading="lazy"` on cards, `onError` fallback, and `MediaPlaceholder` for the 24 records without images.
- **Database integrity:** All `160` Published records remain `Published`; existing `124` images and attributions remain untouched.
- **Backend tests (`npm --prefix server test`):** **82 / 82 passed** across **28 suites** (`1.01s`).
- **Frontend production build (`npm run build`):** Passed (`1.02s`, `2900` modules transformed).
