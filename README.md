# Heritage of Bangladesh — The Living Monograph

> *"Discover, explore, experience, and preserve the heritage of Bangladesh."*

A full-stack digital heritage platform uniting Bangladesh's historic monuments, regional traditions, **interactive 64-district GeoJSON atlas**, **Living Cultural Archive**, verified **local travel guides**, **artisan marketplace**, **community travel journal**, and a role-protected **Admin Workspace** across all **8 divisions and 64 districts**.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://heritage-of-bangladesh.vercel.app)
[![Backend API](https://img.shields.io/badge/API-Render-46E3B7?logo=render&logoColor=black)](https://heritage-of-bangladesh.vercel.app)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Express](https://img.shields.io/badge/Express-5.3-000000?logo=express&logoColor=white)](https://expressjs.com)
[![MySQL](https://img.shields.io/badge/MySQL%208%20%2F%20TiDB-raw%20SQL-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com)

**[Live Site](https://heritage-of-bangladesh.vercel.app)** · **[GitHub Repository](https://github.com/NAYEM2343/heritage-of-bangladesh)** · **[Documentation (`docs/`)](docs/)**

<p align="center">
  <img src="docs/screenshots/home.png" alt="Heritage of Bangladesh homepage hero slideshow and navigation bar" width="800" />
</p>

---

## Table of Contents

1. [Project Overview & Key Features](#1-project-overview--key-features)
2. [Screenshots Gallery](#2-screenshots-gallery)
3. [Tech Stack & Production Architecture](#3-tech-stack--production-architecture)
4. [Database Schema & Verified Data Snapshot](#4-database-schema--verified-data-snapshot)
5. [Research & Heritage Data Pipeline](#5-research--heritage-data-pipeline)
6. [Summary of Work Completed](#6-summary-of-work-completed)
7. [API Overview](#7-api-overview)
8. [Project Structure](#8-project-structure)
9. [Local Development Setup](#9-local-development-setup)
10. [Deployment Overview](#10-deployment-overview)
11. [Known Issues & Roadmap](#11-known-issues--roadmap)
12. [Author & Acknowledgments](#12-author--acknowledgments)

---

## 1. Project Overview & Key Features

### Public Experience
- **Home (`/`):** Full-bleed hero slideshow, live archive marquee, editorial introduction, 8-division bento mosaic, heritage category directory, featured & recently added archive records, and platform statistics.
- **Interactive 64-District Atlas & Destinations (`/destinations`, `/destinations/:slug`):** Custom zero-dependency Mercator-projected GeoJSON SVG map covering all 64 districts with zoom/pan controls, density tiers, division highlighting, tooltips, spider-clustered pins, index view, and optional Google Maps base layer toggle.
- **Living Cultural Archive (`/explore`, `/heritage/:id`):** Keyword search, category filter pills, division filter, sort order (`newest`, `oldest`, `title_asc`, `title_desc`) synced to URL query parameters, source/image attribution display, and linked nearby destinations.
- **Verified Travel Guides (`/guides`, `/guides/:id`, `/guides/apply`, `/guides/me`):** Filterable directory by division, district, language, and daily rate (BDT), guide application flow, and verified guide profile management.
- **Artisan Marketplace (`/marketplace`, `/marketplace/:productSlug`, `/cart`, `/checkout`, `/orders`):** Category-filtered catalog of regional Bangladeshi crafts, seller application & dashboard (`/marketplace/sell`, `/marketplace/seller/*`), product image uploads, cart management, and order lifecycle tracking.
- **Community & Travel Passport (`/community`, `/profile`, `/profile/visited`):** Community posts, comments, likes, public member profiles, content reporting, editable user profiles with avatar upload, and a **64-District Visited Passport**.

### Admin Workspace (`/admin`)
- Protected by `<ProtectedRoute requiredRole="ADMIN">` on the client and `authenticateToken` + `authorizeRoles('ADMIN')` on `/api/admin/*`.
- **Overview (`/admin`):** Live KPI summary cards (users, districts, heritage records by status, community posts, seller/guide applications, orders, and open reports).
- **Heritage Archive Management (`/admin/heritage`):** Full CRUD, `Draft` / `Published` / `Archived` workflow transitions, cascading division/district filters, server-side pagination, image rows, and two-step delete confirmation.
- **Operations & Moderation:** Seller verification (`/admin/sellers`), guide application review (`/admin/guides`), marketplace order fulfillment (`/admin/orders`, `/admin/orders/:id`), community post/report moderation (`/admin/community`), plus destinations/products/users management pages.

### Authentication & Security
- `HS256` JWT sessions stored in **`HttpOnly` cookies** (`SameSite=Lax`, `Secure` in production) with `Authorization: Bearer` compatibility.
- **Live DB role & status check:** `authenticateToken` queries active `account_status` and current `roles` from MySQL/TiDB on every protected request to prevent stale JWT privileges.
- **CSRF protection:** HMAC-SHA256 signed double-submit CSRF tokens enforced by **`protectCookieMutations`** on `/api` mutations (with explicit route-level verification after rate limiters on `/api/auth/{login,register,logout}`).
- **Normalized RBAC:** `users`, `roles` (`REGISTERED_USER`, `SELLER`, `GUIDE`, `ADMIN`), and `user_roles` join table.
- **Hardening:** `helmet`, strict allowlisted `cors` (no wildcard default), `express-rate-limit` on login/register, and `multer` uploads validated by both MIME type and magic-byte header signature.

---

## 2. Screenshots Gallery

<table>
  <tr>
    <td align="center">
      <img src="docs/screenshots/home.png" alt="Home page hero slideshow featuring Wari-Bateshwar Archaeological Site" width="400" /><br />
      <sub><strong>Home</strong> — Hero slideshow, logo mark &amp; navigation</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/destinations-map.png" alt="Interactive 64-district GeoJSON atlas map showing 189 destinations" width="400" /><br />
      <sub><strong>Destinations Atlas</strong> — 189 destinations across 57/64 districts</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/archive.png" alt="Living Cultural Archive search and category filters" width="400" /><br />
      <sub><strong>Living Cultural Archive</strong> — Search, division &amp; 10 category filters</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/guides.png" alt="Verified Travel Guides directory across 8 divisions" width="400" /><br />
      <sub><strong>Verified Guides</strong> — 8 credentialed guides across 8 divisions</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="docs/screenshots/marketplace.png" alt="Regional Artisan Marketplace displaying 33 published products" width="520" /><br />
      <sub><strong>Artisan Marketplace</strong> — 33 published products across 11 craft categories</sub>
    </td>
  </tr>
</table>

<!-- Uncomment after capturing docs/screenshots/admin-dashboard.png (requires admin login)
<p align="center">
  <img src="docs/screenshots/admin-dashboard.png" alt="Admin Workspace overview dashboard with live KPI cards" width="800" />
</p>
-->

---

## 3. Tech Stack & Production Architecture

| Layer | Technology | Version (from `package.json`) | Hosting |
| --- | --- | --- | --- |
| **Frontend** | React, React Router, Vite, Motion, Lucide React | `react ^19.3.1`, `react-router ^8.5.3`, `vite ^8.4.0`, `motion ^14.14.0`, `lucide-react ^1.85.0` | **Vercel** |
| **Backend** | Node.js, Express, `mysql2/promise`, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `multer`, `dotenv` | `express ^5.3.0`, `mysql2 ^3.26.0`, `bcryptjs ^3.0.3`, `jsonwebtoken ^9.0.3`, `helmet ^9.0.0`, `cors ^2.8.6`, `express-rate-limit ^8.7.5`, `multer ^2.5.0`, `dotenv ^18.0.10` | **Render** |
| **Database** | TiDB Cloud Serverless (production, TLS via `DB_SSL=true`) / MySQL 8.0+ (local dev) | Raw SQL (`mysql2/promise`), **no ORM** | **TiDB Cloud** |

```text
  Browser (Desktop / Mobile)
          │
          ▼
  ┌───────────────────────────┐
  │   Vercel (React 19 SPA)   │  client/vercel.json
  │   • Static assets & /geo  │  rewrites /api/* & /uploads/*
  │   • SPA fallback /*       │  to Render backend origin
  └────────────┬──────────────┘
               │  Same-origin cookies + X-CSRF-Token
               ▼
  ┌───────────────────────────┐
  │   Render (Express 5 API)  │  server/src/server.js
  │   • JWT + CSRF + RBAC     │  (Free tier may spin down when idle)
  │   • Multer uploads        │
  └────────────┬──────────────┘
               │  TLS (DB_SSL=true) / mysql2/promise
               ▼
  ┌───────────────────────────┐
  │   TiDB Cloud (MySQL 8     │  52 canonical tables
  │   wire-compatible)        │  InnoDB / utf8mb4_unicode_ci
  └───────────────────────────┘
```

---

## 4. Database Schema & Verified Data Snapshot

The canonical **52-table** schema (`InnoDB`, `utf8mb4_unicode_ci`) is built from:
- **`database/baseline/01_canonical_schema.sql`** — 47 baseline domain tables.
- **`database/migrations/001_destination_metadata_links.sql`** — adds `destination_sources`, `destination_image_attributions`, and `destination_heritage_links`.
- **`database/migrations/002_heritage_image_attributions.sql`** — adds `heritage_image_attributions`.
- **`schema_migrations`** — tracks applied migrations via `npm run db:migrate`.

### Table Groups
- **Identity & RBAC:** `users`, `roles`, `user_roles`, `user_profiles`, `user_addresses`, `notifications`, `activity_logs`
- **Geography:** `divisions`, `districts`, `geographical_locations`
- **Cultural Archive & Attributions:** `heritage_categories`, `heritage_records`, `heritage_images`, `heritage_image_attributions`
- **Tourism & Links:** `destination_categories`, `tourist_destinations`, `destination_images`, `destination_sources`, `destination_image_attributions`, `destination_heritage_links`, `favorite_destinations`, `travel_itineraries`, `itinerary_items`, `travel_journals`
- **Guides:** `guides`, `guide_availability`, `guide_bookings`, `guide_expertise`, `guide_verification`
- **Marketplace, Cart, Orders & Payments:** `sellers`, `seller_verification`, `product_categories`, `products`, `product_images`, `shopping_carts`, `cart_items`, `orders`, `order_items`, `shipping_addresses`, `payment_methods`, `payments`, `payment_transactions`, `refunds`
- **Community & Travel Tracking:** `community_posts`, `post_comments`, `post_districts`, `post_images`, `post_likes`, `reports`, `reviews`, `visited_districts`

### Production Data Snapshot (Verified TiDB Cloud)

| Table | Production Count | Notes |
| --- | --- | --- |
| `districts` | **64** | 1:1 with `client/public/geo/district-mapping.json` |
| `heritage_categories` | **10** | Canonical archive taxonomy |
| `heritage_records` | **198 `Published` + 1 `Archived`** | `id = 19` (*Nateshwar Deul Archaeological Site*) retained strictly for FK integrity with `destination_id = 24` |
| `heritage_images` | **198** | 1:1 with published heritage records |
| `heritage_image_attributions` | **198** | License, author & source metadata |
| `destination_heritage_links` | **26** | Cross-links between destinations and archive entries |
| `tourist_destinations` | **189** | Live TiDB count (local MySQL currently holds 196) |
| `guides` | **8** | Verified regional guides across 8 divisions |
| `sellers` | **9** | Approved artisan studios |
| `products` / `product_images` | **33 / 33** | 1:1 unique photography across 11 categories |

*(User accounts and personal details are intentionally excluded.)*

---

## 5. Research & Heritage Data Pipeline

Cultural archive data was assembled through a structured, auditable ingestion pipeline:
- **Source & Audit Layers:** `research/normalized/` (batch JSONs), `research/reports/` (JSON/Markdown validation outputs), `research/images/` (`raw/`, `normalized/`, `inventory/`, `reports/`), and `docs/research/` (planning, editorial audits, publication & remediation reports).
- **Batches:** Dhaka Batches **01–06** (`BD-HER-DHA-01` .. `BD-HER-DHA-06`) and National Expansion (**`BD-HER-NAT-01`**).
- **Key Scripts (`server/src/scripts/`):**
  - `importResearchHeritage.js` — Preview-first normalized batch importer requiring explicit approval hash before writing.
  - `seedDemoHeritage.js` — Idempotent 5-record starter seed.
  - `seedCoreLookups.js` — Canonical lookup seeder (`roles`, `divisions`, `districts`, `heritage_categories`, `destination_categories`, `payment_methods`).
  - `seedProductCategories.js`, `seedGuides.js`, `seedProducts.js`, `seedAdmin.js`, `importDestinations.js`, `runMigrations.js`.
- **Attribution Tracking:** Image licenses, authors, and institutional/encyclopedic references (including Wikimedia Commons, Banglapedia, UNESCO, and Ramsar sources cited in `docs/research/`) are tracked per record via `destination_image_attributions`, `destination_sources`, and `heritage_image_attributions`.

---

## 6. Summary of Work Completed

Major milestones verified in `git log` and production rollout:
- **Full-stack platform & interactive 64-district GeoJSON atlas** with zoom/pan, density tiers, division filtering, and optional Google Maps base layer toggle.
- **Canonical 52-table schema consolidation** with repeatable migrations (`001_destination_metadata_links.sql`, `002_heritage_image_attributions.sql`) and CI MySQL verification (`.github/workflows/ci.yml`).
- **Dark theme, motion primitives, hero slideshow, compact scroll rail, and URL-synced archive filtering** (`q`, `category`, `division`, `sort`).
- **Research ingestion pipeline, editorial audits, and attribution enrichment** across Dhaka batches 01–06 and National Expansion.
- **RBAC Admin Workspace** with full Heritage Archive CRUD, workflow transitions, seller/guide verification, order fulfillment, and community moderation.
- **Brand identity update:** Transparent Bangladesh map silhouette favicon (`client/public/favicon.png`), `apple-touch-icon.png`, and header brand mark deployed via Vercel (`65bac1d`).
- **Production deployment & archive sync:** Added `client/vercel.json` (`/api/*` & `/uploads/*` proxy rewrites to Render + SPA fallback) (`4385ef1`), idempotent seller provisioning in `seedProducts.js`, and synced production TiDB Cloud from the 5 starter demo rows to **198 published records + 1 FK-linked archived record, 198 images, 198 attributions, and 26 destination links** via pre-flight ID/FK parity checks and idempotent UTF-8 import.

---

## 7. API Overview

Mounted in `server/src/app.js` (protected by `protectCookieMutations` CSRF middleware on `/api`):

| Module | Base Path | Auth / Guard Summary |
| --- | --- | --- |
| Health | `/`, `/api/health/db` | Public |
| Auth | `/api/auth` | Public (`csrf-token`, `register`, `login`, `logout` with rate limits); `authenticateToken` (`/me`) |
| Users | `/api/users` | `authenticateToken` (profile read/update + validated avatar upload) |
| Heritage Archive | `/api/heritage` | Public (categories, list, detail); `ADMIN` (create, update, status, delete, admin list) |
| Geography | `/api/divisions`, `/api/districts` | Public |
| Visited Passport | `/api/visited` | `authenticateToken` |
| Destinations | `/api/destinations` | Public |
| Guides | `/api/guides` | Public (list, detail); `authenticateToken` (apply); `GUIDE` + `requireVerifiedGuide` (`/me/profile`) |
| Products | `/api/products` | Public |
| Sellers | `/api/sellers` | `authenticateToken` (apply); `SELLER` + `requireApprovedSeller` (products, images, orders) |
| Cart | `/api/cart` | `authenticateToken` |
| Orders | `/api/orders` | `authenticateToken` |
| Community | `/api/community/posts`, `/api/community/authors/:id`, `/api/community/reports` | Public read; `authenticateToken` for posts, comments, likes, and reports |
| Admin | `/api/admin` | `authenticateToken` + `authorizeRoles('ADMIN')` |

---

## 8. Project Structure

```text
heritage-of-bangladesh/
├── package.json                  # Root delegation scripts (dev, build, test, db:migrate, seed:*)
├── .github/workflows/ci.yml      # Frontend build + MySQL-backed backend test CI
├── client/                       # React 19 + Vite 8 frontend (Vercel)
│   ├── vercel.json               # SPA fallback + /api and /uploads rewrites to Render
│   ├── vite.config.js            # Dev server (:5173) + proxy to :5000
│   ├── .env.example              # Optional VITE_GOOGLE_MAPS_API_KEY
│   ├── public/                   # favicon.png, apple-touch-icon.png, geo/, images/
│   └── src/                      # pages/, components/, routes/, services/, context/, styles/
├── server/                       # Express 5 REST API (Render)
│   ├── .env.example              # Backend environment template (placeholders only)
│   ├── src/                      # app.js, server.js, config/, middleware/, modules/, scripts/, uploads/
│   └── tests/                    # Automated tests (`node --test`)
├── database/
│   ├── baseline/                 # 01_canonical_schema.sql (47 tables)
│   ├── migrations/               # 001_destination_metadata_links.sql, 002_heritage_image_attributions.sql
│   ├── schema/                   # Legacy pre-refactor SQL DDL (do not run against canonical DB)
│   └── seed/                     # Legacy seeds + JSON datasets
├── docs/                         # API_CONTRACT, DATABASE_SCHEMA, TESTING, admin-panel-overview, research/, screenshots/
└── research/                     # normalized/, reports/, images/
```

---

## 9. Local Development Setup

### Prerequisites
- **Node.js** (LTS `v20+` recommended) & **npm**
- **MySQL 8.0+** (`InnoDB`, `utf8mb4_unicode_ci`)
- **Git**

### Setup Steps
```bash
# 1. Clone and install dependencies
git clone https://github.com/NAYEM2343/heritage-of-bangladesh.git
cd heritage-of-bangladesh
npm --prefix server install
npm --prefix client install

# 2. Configure environment files (use placeholders from .env.example)
cp server/.env.example server/.env
# Required in server/.env: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET
# Optional: DB_SSL, DB_SSL_REJECT_UNAUTHORIZED, CSRF_SECRET, CORS_ORIGIN, TRUST_PROXY,
#           AUTH_LOGIN_RATE_LIMIT_MAX, AUTH_REGISTER_RATE_LIMIT_MAX, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME

# 3. Initialize a fresh empty MySQL database
mysql -u <mysql_user> -p -e "CREATE DATABASE heritage_of_bangladesh CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u <mysql_user> -p heritage_of_bangladesh < database/baseline/01_canonical_schema.sql
npm run db:migrate

# 4. Seed canonical lookups, categories, guides, products, and optional demo/admin data
npm run seed:lookups
npm run seed:categories
npm run seed:guides
npm run seed:products
npm run seed:heritage          # optional 5 starter heritage records
npm run seed:admin             # optional; requires ADMIN_EMAIL and ADMIN_PASSWORD in server/.env

# 5. Run dev servers in two separate terminals
npm run dev:server             # http://localhost:5000
npm run dev:client             # http://localhost:5173 (proxies /api & /uploads -> :5000)
```

### Build & Test Commands
```bash
npm run build                  # Vite production build -> client/dist/
npm test                       # Backend automated tests (`node --test tests/*.test.js`)
```

---

## 10. Deployment Overview

- **Frontend (Vercel):**
  - Root directory: `client/` | Build command: `npm run build` | Output directory: `dist`
  - `client/vercel.json` proxies `/api/:path*` and `/uploads/:path*` to the Render backend origin so `HttpOnly` `SameSite=Lax` auth and CSRF cookies share the same browser origin, followed by the SPA fallback `/(.*)` → `/index.html`.
  - Optional env var: `VITE_GOOGLE_MAPS_API_KEY` (restrict by HTTP referrer in Google Cloud Console).
- **Backend (Render):**
  - Root directory: `server/` | Start command: `npm start`
  - Required env vars: `NODE_ENV=production`, `TRUST_PROXY=1`, `CORS_ORIGIN` (explicit Vercel origin), `JWT_SECRET` (≥ 32 random chars), `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`.
- **Database (TiDB Cloud Serverless):**
  - MySQL 8 wire-compatible over TLS (`DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=true`).
  - **Safe sync checklist:** Export SQL dumps with UTF-8 without BOM (`--default-character-set=utf8mb4 --single-transaction --no-create-info --skip-triggers --complete-insert --insert-ignore`), load tables in FK order, and run read-only ID/FK parity checks before applying.

---

## 11. Known Issues & Roadmap

- **Missing local heritage images (confirmed):** `30` of `198` `heritage_images` entries reference local `/images/heritage/*.jpg` paths that are not currently present under `client/public/images/heritage/` (`60` local files exist; `108` are external URLs). Restore those 30 files or update them to verified external URLs so they do not 404 in production.
- **Destination count delta:** Local MySQL currently contains `196` `tourist_destinations` rows vs. `189` in production TiDB Cloud.
- **Render Free-tier cold start:** The backend service may pause after periods of inactivity, causing a brief initial load delay on the first API request.
- **Persistent upload storage:** `server/src/uploads/` on Render's free tier is ephemeral; migrating avatar/product uploads to S3-compatible object storage (e.g., Cloudflare R2) or Cloudinary is recommended for durable production media.
- **Future enhancements:** Saved heritage bookmarks/wishlists, guide booking workflow integration, real payment gateway integration, and database-backed bilingual (`bn`/`en`) content.

---

## 12. Author & Acknowledgments

- **Author:** **Md. Nayem Sheikh** ([@NAYEM2343](https://github.com/NAYEM2343)) — Computer Science & Engineering, Southeast University.
- **Reference & Archival Sources:** Historical and cultural documentation compiled from verified sources recorded in `docs/research/` and database attribution tables, including Wikimedia Commons, Banglapedia, UNESCO, and Ramsar references.
