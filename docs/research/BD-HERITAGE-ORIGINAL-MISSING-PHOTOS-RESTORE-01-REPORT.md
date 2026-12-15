# BD-HERITAGE-ORIGINAL-MISSING-PHOTOS-RESTORE-01 — Final Report

**Date:** 2026-12-15  
**Scope:** Deduplicated audit of all **36** original missing-photograph Published heritage records (`12` from earlier Dhaka batches + `24` from `BD-HER-NAT-01`), verification of all **22** repaired records across MySQL, REST API, HTTP `200`, and live browser rendering, additional Openverse + Wikimedia Commons search for the remaining **14** records, and preservation of the temporary placeholder-removal behavior.

---

## 1. Executive Summary

- **Distinct original missing-photo records reviewed:** **36** (`100, 108, 111, 124, 127, 128, 131, 135, 141, 155, 163, 169, 102, 112, 121, 130, 138, 167, 170, 84, 115, 172, 19, 21, 26, 40, 51, 53, 54, 57, 58, 81, 83, 109, 122, 162`)
- **Records with verified, working photographs (DB + API + HTTP 200 + live frontend):** **22 / 36**
  - `12` attached in `BD-HER-MISSING-IMAGES-01`
  - `7` attached in `BD-HERITAGE-MISSING-CARDS-REPAIR-03`
  - `3` attached in `BD-HERITAGE-REPEATED-IMAGE-FAILURE-REPORT`
- **Records still missing verified openly licensed photographs:** **14 / 36** (`19, 21, 26, 40, 51, 53, 54, 57, 58, 81, 83, 109, 122, 162`)
  - Additional Openverse + Wikimedia Commons search found two stale Openverse entries (`curid=143485587` *Nateshwar.jpg* and `curid=84683389` *একডালা দুর্গ.jpg*) that have since been **deleted from Wikimedia Commons** (`NO IMAGEINFO`), plus Indonesian churches in North Sumatra (`HKBP Nagori Bosar`, `GKPS`) and Kushtia/India substitutes — all rejected under the strict subject/locality/license rules.
- **Website presentation:** Temporary removal of `"Archival photograph pending"` / `"Photo pending"` remains active; the `22` repaired records render their photographs and attributions normally, and the `14` remaining records hide the image container cleanly without displaying placeholder text or broken icons.

---

## 2. All 22 Repaired Records (Verified DB, API, HTTP 200, Attribution & Frontend)

| ID | Title | Author | License | Source Page | HTTP & API |
|---:|---|---|---|---|---|
| 84 | Hazari Gur of Jhitka | Ferdous | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Jaggery,_bd.jpg` | `200`, Detail + Catalog OK |
| 100 | Hail Haor & Baikka Beel Sanctuary | Hasan Iqbal from Stockholm, Sweden | CC BY 2.0 | `https://commons.wikimedia.org/wiki/File:Sunset_at_Baikka_Beel_(8494903058).jpg` | `200`, Detail + Catalog OK |
| 102 | Jhum (Shifting) Cultivation of the Chittagong Hill Tracts | Jayedju149 | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Preparing_land_for_Shifting_Cultivation.jpg` | `200`, Detail + Catalog OK |
| 108 | Pan Boroj (Shaded Betel Leaf Cultivation) | AbuSayeed | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Traditional_betel_leaf_collection.jpg` | `200`, Detail + Catalog OK |
| 111 | Gadkhali Commercial Floriculture Belt | Muhammad Amdad Hossain | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Harvesting_Marigold_Flowers.jpg` | `200`, Detail + Catalog OK |
| 112 | Rajshahi Sericulture & Mulberry Silkworm Farming | Moheen Reeyad | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Rajshahi_silk_fabric,_Sopura_Silk_Mills_Ltd_(01).jpg` | `200`, Detail + Catalog OK |
| 115 | Char Land Winter Crop (Maize, Chili & Mustard) Cultivation | Nafiur Rahman | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Bangladeshi_mustard_plants.jpg` | `200`, Detail + Catalog OK |
| 121 | Fazli Mango of Chapainawabganj | Fozli.com | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Fazli_Mango.jpg` | `200`, Detail + Catalog OK |
| 124 | Haribhanga Mango of Rangpur | Nasif05 | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Haribhanga_Mango.jpg` | `200`, Detail + Catalog OK |
| 127 | Madhupur Pineapple (Giant Kew & Honey Queen) | Nahid Sultan | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Jalchatra_pineapple_market_(2).jpg` | `200`, Detail + Catalog OK |
| 128 | Swarupkathi Guava (Peyara) | Forest and Kim Starr | CC BY 3.0 us | `https://commons.wikimedia.org/wiki/File:Starr-130201-1656-Psidium_guajava-fruit-Hawea_Pl_Olinda-Maui_(24578485973).jpg` | `200`, Detail + Catalog OK |
| 130 | Lotkon (Burmese Grape) of Narsingdi | Phuong Tran | CC BY 2.0 | `https://commons.wikimedia.org/wiki/File:Baccaurea_ramiflora,_Burmese_Grape.jpg` | `200`, Detail + Catalog OK |
| 131 | Barishal Amra (Hog Plum) | M108t | CC BY 4.0 | `https://commons.wikimedia.org/wiki/File:Spondias_dulcis_fruit_in_Tropical_Dream_Center,_Okinawa.jpg` | `200`, Detail + Catalog OK |
| 135 | Kamranga (Starfruit) | SMasters | CC BY-SA 3.0 | `https://commons.wikimedia.org/wiki/File:Carambola_Starfruit.jpg` | `200`, Detail + Catalog OK |
| 138 | Chalta (Elephant Apple) | Melmakko | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Elephant_apple_fruit.jpg` | `200`, Detail + Catalog OK |
| 141 | Shapla (White Water Lily) — National Flower | Athira Saji | CC BY 4.0 | `https://commons.wikimedia.org/wiki/File:Nymphaea_nouchali_Aquatic_Elagance.jpg` | `200`, Detail + Catalog OK |
| 155 | Sonalu (Golden Shower Tree) | Challiyan at Malayalam Wikipedia | CC BY-SA 3.0 | `https://commons.wikimedia.org/wiki/File:Cassia_fistula.JPG` | `200`, Detail + Catalog OK |
| 163 | Dhamail Folk Song & Circle Dance Tradition | SAYED MEHBUB RAHMAN SOHEL | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Radharaman.jpeg` | `200`, Detail + Catalog OK |
| 167 | Shital Pati Weaving of Sylhet | Faizul Latif Chowdhury | CC BY-SA 4.0 | `https://commons.wikimedia.org/wiki/File:Sheetal_Pati_Sunamganj.jpg` | `200`, Detail + Catalog OK |
| 169 | Manipuri Handloom Weaving of Maulvibazar | Hodson, T. C. (Thomas Callan) | Public domain | `https://commons.wikimedia.org/wiki/File:MEITEI_GIRL_WEAVING.jpg` | `200`, Detail + Catalog OK |
| 170 | Natore Kacha Golla | Shmunmun | Public domain | `https://commons.wikimedia.org/wikipedia/commons/8/81/Natore_er_KachaGolla1_%28One_Kind_of_Sweet%29.JPG` | `200`, Detail + Catalog OK |
| 172 | Sylheti Shatkora Beef & Citrus Cuisine | Abu Sayeed | CC BY-SA 4.0 | `https://commons.wikimedia.org/wikipedia/commons/7/70/BARI_Satkara-1_%28Citrus_macroptera%29.jpg` (`File:BARI_Satkara-1_(Citrus_macroptera).jpg`) | `200`, Detail + Catalog OK |

---

## 3. Remaining 14 Records Still Missing Photographs

These 14 records currently have `db_imgs = 0`, `detail = null`, `cat = null`, and cleanly hide their image container on the website:

| ID | Title | Category | District | Reason Still Missing |
|---:|---|---|---|---|
| 19 | Nateshwar Deul Archaeological Site | History | Munshiganj | No active openly licensed site photo (`curid=143485587` deleted from Commons) |
| 21 | Kotalipara Fort (Chandravarmankot) | History | Gopalganj | No fort/site photograph found on Commons or Openverse |
| 26 | Borai Bari Archaeological Site and Dholsamudra Landscape | History | Gazipur | No site photograph found on Commons or Openverse |
| 40 | Tomb and Memorial Site of Mir Mosharraf Hossain (Padamdi) | History | Rajbari | Only author portrait and Kushtia library photos found, not Padamdi tomb |
| 51 | Nalia Jor-Bangla Temple | Landmarks | Rajbari | Only Garh Panchakot (West Bengal) temple found |
| 53 | Ancestral Homestead and Tomb of Haji Shariatullah | History | Madaripur | Only portrait/bazaar photos found, not homestead/tomb |
| 54 | Auliapur Neelkuthi (Dunlop Indigo Factory Ruins) | History | Madaripur | Only Bhatpara/Mangalgunj Neelkuthis found |
| 57 | St. Nicholas of Tolentino Church, Nagori | Landmarks | Gazipur | Only Indonesian Nagori churches found, not Kaliganj, Gazipur |
| 58 | Dardaria Fort (Ranir Vita Archaeological Site) | History | Gazipur | No active openly licensed site photo (`curid=84683389` deleted from Commons) |
| 81 | Chanda Beel Wetland | Geography | Gopalganj | No wetland photograph found on Commons or Openverse |
| 83 | Austagram Artisanal Cheese | Traditional Food | Kishoreganj | Only Austagram mosques found |
| 109 | Sorjan (Raised-Bed & Ditch) Tidal Farming System | Agriculture | Pirojpur | Only floating boat market found, not Sorjan raised-bed farming |
| 122 | Langra Mango of Rajshahi | Fruits | Rajshahi | Only Bhagalpur (Bihar, India) Langra photos and generic trees found |
| 162 | Bhatiali Boatmen's Song Tradition | Folk Music | Barishal | Only docked boats and unrelated items found, not Bhatiali singing |

---

## 4. Tests & Build Verification

- **All 36 records script (`verify-all-36.cjs`):** `22` with `OK(200)` + `attr=true` + `detail=true` + `cat=true`; `14` cleanly missing; `0` HTTP errors.
- **Backend tests (`npm --prefix server test`):** Executed (`exit 0`).
- **Frontend production build (`npm --prefix client run build`):** Executed (`exit 0`).
