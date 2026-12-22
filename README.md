# Heritage of Bangladesh — A Unified Digital Heritage Platform

> *"Discover, explore, experience, and preserve the heritage of Bangladesh."*

Heritage of Bangladesh is a full-stack web platform organizing Bangladesh's regional heritage, division and district explorer, interactive district map, tourist destinations, local guides, regional marketplace, and community travel journal across all 8 divisions and 64 districts.

---

## 1. Project Overview & Architecture

- **Frontend (`client/`):** React 19 + React Router 8 single-page application bundled with Vite 8. Uses `fetch` with cookie credentials (`credentials: 'include'`), in-memory CSRF token handling, and Vite's dev proxy for `/api` and `/uploads`.
- **Backend (`server/`):** Node.js + Express 5 REST API with MySQL (`mysql2/promise`), `HS256` JWT authentication stored in `HttpOnly` cookies (with Bearer token header compatibility), HMAC-SHA256 signed double-submit CSRF protection, `helmet`, allowlisted `cors`, `express-rate-limit`, and `multer` file uploads.
- **Database (`database/`):** MySQL 8.0+ (`InnoDB`, `utf8mb4_unicode_ci`) canonical **52-table** schema initialized from `database/baseline/01_canonical_schema.sql` (`47` tables) plus `schema_migrations`, `database/migrations/001_destination_metadata_links.sql` (`3` destination metadata tables), and `database/migrations/002_heritage_image_attributions.sql` (`heritage_image_attributions`).

---

## 2. Prerequisites

- **Node.js & npm:** Modern Node.js LTS (`v20+` / `v22+` recommended; uses native `node:test` runner and global `fetch`/`FormData`; no `engines` constraint is pinned in `package.json`) with `npm`.
- **MySQL:** MySQL `8.0+` supporting `InnoDB`, `utf8mb4_unicode_ci`, JSON columns, and `CHECK` constraints.
- **Git:** For cloning and version control.

---

## 3. Repository Structure

```text
heritage-of-bangladesh/
├── package.json                     # Root convenience scripts (delegates via npm --prefix)
├── .github/workflows/ci.yml         # CI pipeline (frontend build + MySQL-backed backend tests)
├── README.md                        # Developer setup and operations guide
├── client/                          # React + Vite frontend
│   ├── .env.example                 # Notes Vite built-in env behavior (no VITE_* vars required)
│   ├── package.json                 # Frontend scripts: dev, build, preview
│   ├── vite.config.js               # Dev server on :5173 + proxy (/api, /uploads -> :5000)
│   ├── public/
│   │   ├── geo/                     # District GeoJSON boundaries & mapping JSON
│   │   └── images/
│   │       ├── destinations/        # 189 destination images served publicly
│   │       └── heritage/            # 60 heritage images served publicly
│   └── src/                         # Pages, routes, auth context, services, UI components
├── server/                          # Express 5 REST API
│   ├── .env.example                 # Safe backend environment template
│   ├── package.json                 # Backend scripts: start, dev, db:migrate, seed:*, test
│   ├── src/
│   │   ├── app.js                   # Express app, Helmet, CORS, CSRF middleware, /uploads, routes
│   │   ├── server.js                # Startup env validation, HTTP listener & graceful shutdown
│   │   ├── config/                  # MySQL pool (db.js) & env/security validators (env.js)
│   │   ├── middleware/              # Auth (live DB role refresh), RBAC, CSRF, rate limiters, Multer + magic-byte upload checks, error handlers
│   │   ├── modules/                 # auth, users, districts, heritage, tourism, marketplace, community, visited, admin
│   │   ├── scripts/                 # runMigrations.js, seedCoreLookups.js, seedProductCategories.js, seedAdmin.js, seedDemoHeritage.js, importResearchHeritage.js, importDestinations.js
│   │   └── uploads/                 # Runtime avatar & product upload directory (.gitkeep tracked; uploads ignored)
│   └── tests/                       # Backend automated tests (`node --test`)
└── database/
    ├── baseline/
    │   └── 01_canonical_schema.sql  # Canonical 47-table pre-migration MySQL DDL (schema only)
    ├── migrations/
    │   ├── 001_destination_metadata_links.sql  # Adds destination_sources, destination_image_attributions, destination_heritage_links
    │   └── 002_heritage_image_attributions.sql # Adds heritage_image_attributions
    ├── schema/                      # Legacy pre-refactor SQL DDL (NOT compatible with canonical live schema)
    └── seed/                        # Legacy SQL seeds + destinations_dataset.json + heritage_dhaka_part01.json
```

---

## 4. Installation

### 1. Clone the repository

```bash
git clone https://github.com/NAYEM2343/heritage-of-bangladesh.git
cd heritage-of-bangladesh
```

### 2. Install dependencies

Root `package.json` holds delegation scripts only; install dependencies in each subproject:

```bash
npm --prefix server install
npm --prefix client install
```

### 3. Configure environment files

Copy the backend environment template to `server/.env` and fill in your local MySQL credentials and a strong `JWT_SECRET`:

```bash
cp server/.env.example server/.env
```

*(On Windows PowerShell, use `Copy-Item server\.env.example server\.env`.)*

Required keys in `server/.env`:
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (and optional `DB_PORT`, default `3306`; optional `DB_SSL=true` and `DB_SSL_REJECT_UNAUTHORIZED=true|false`)
- `JWT_SECRET` (startup validates presence via `validateEnv()`)

Optional keys in `server/.env`:
- `PORT` (default `5000`)
- `NODE_ENV` (`development` by default; `production` enables `Secure` cookies and disables dev CORS defaults)
- `CORS_ORIGIN` (or `CORS_ORIGINS`; comma-separated allowed origins; defaults to `http://localhost:5173,http://127.0.0.1:5173` outside production)
- `CSRF_SECRET` (if unset, derived via HMAC-SHA256 from `JWT_SECRET`)
- `AUTH_LOGIN_RATE_LIMIT_MAX` (default `10`), `AUTH_REGISTER_RATE_LIMIT_MAX` (default `5`)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` (used only by `npm run seed:admin`)
- `SEED_DRY_RUN` (optional dry-run flag for `npm run seed:categories`)

Frontend environment: see [client/.env.example](client/.env.example). No custom `VITE_*` variables are currently required.

---

## 5. Database Initialization

> **WARNING — Existing Populated Databases:**
> **NEVER** run `database/baseline/01_canonical_schema.sql` against an existing populated `heritage_of_bangladesh` database unless you are intentionally setting up an empty schema. Always point `DB_NAME` to a fresh, empty database for clean initialization.
>
> Also note that the legacy SQL files in `database/schema/` and `database/seed/*.sql` target an outdated 17-table design and **are not compatible** with the canonical 52-table schema or the current backend.

### Initializing a fresh database

1. **Create an empty MySQL database** matching `DB_NAME` in `server/.env`:

   ```sql
   CREATE DATABASE heritage_of_bangladesh
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```

2. **Import the canonical 47-table baseline schema:**

   ```bash
   mysql -h 127.0.0.1 -P 3306 -u <your_mysql_user> -p heritage_of_bangladesh < database/baseline/01_canonical_schema.sql
   ```

   This creates the **47 pre-migration domain tables** (`InnoDB`, `utf8mb4_unicode_ci`, zero seed rows).

3. **Run pending migrations** (creates `schema_migrations`, applies `001_destination_metadata_links.sql` adding `destination_sources`, `destination_image_attributions`, and `destination_heritage_links`, and applies `002_heritage_image_attributions.sql` adding `heritage_image_attributions` for a total of **52 tables**):

   ```bash
   npm run db:migrate
   ```

   *(Equivalent to `npm --prefix server run db:migrate`.)*

### Existing populated database behavior

If your database already has all 52 tables and `schema_migrations` already records both migrations, `npm run db:migrate` safely skips previously recorded migrations.

---

## 6. Reference Data, Demo Data & Administrator Setup

### `npm run seed:lookups` (canonical lookup seed for fresh databases)

Runs `server/src/scripts/seedCoreLookups.js` idempotently using `INSERT ... ON DUPLICATE KEY UPDATE` to populate:
- `roles` (`REGISTERED_USER`, `SELLER`, `GUIDE`, `ADMIN`)
- `divisions` (8 divisions)
- `districts` (64 districts aligned with `client/public/geo/district-mapping.json`)
- `heritage_categories` (10 canonical categories)
- `destination_categories` (6 categories from `database/seed/destinations_dataset.json`)
- `payment_methods` (`COD`, `BKASH`, `NAGAD`, `SSLCOMMERZ`)

```bash
npm run seed:lookups
```

### `npm run seed:categories` (marketplace product categories)

Runs `server/src/scripts/seedProductCategories.js`. Supports `SEED_DRY_RUN=true` (or `--dry-run`) to preview operations without writing to MySQL.

```bash
npm run seed:categories
```

### `npm run seed:admin` (optional)

Runs `server/src/scripts/seedAdmin.js`. Safely creates an `ADMIN` user (or promotes an existing user by email without altering their password) inside a transaction.
- **Prerequisites:**
  - `roles` table must contain `role_code = 'ADMIN'` (run `npm run seed:lookups` first on fresh DBs).
  - Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (minimum 8 characters when creating a new account) and optionally `ADMIN_NAME` in `server/.env` or process environment.
- **Command:**

  ```bash
  npm run seed:admin
  ```

### `npm run seed:heritage` (optional demo data)

Runs `server/src/scripts/seedDemoHeritage.js`. Idempotently inserts 5 sample `heritage_records` and `heritage_images` rows referencing files under `client/public/images/heritage/`.
- **Prerequisites:** Run `npm run seed:lookups` first so `districts` (`bagerhat`, `dhaka`, `narayanganj`, `bogura`, `kushtia`) and `heritage_categories` (`landmarks`, `history`, `arts-and-crafts`, `traditional-food`, `folk-music`) exist.
- **Command:**

  ```bash
  npm run seed:heritage
  ```

### `npm run seed:heritage:dhaka` (research-backed Dhaka batch import)

Runs `server/src/scripts/importResearchHeritage.js --batch BD-HER-DHA-01 --file ../database/seed/heritage_dhaka_part01.json` (preview-first unless approved with `--approve` and matching `--preview-hash`).

```bash
npm run seed:heritage:dhaka
```

### Destination dataset import (optional, no npm script)

`server/src/scripts/importDestinations.js` imports `database/seed/destinations_dataset.json` into `destination_categories`, `tourist_destinations`, `geographical_locations`, `destination_sources`, `destination_images`, `destination_image_attributions`, and `destination_heritage_links` (verifying that image files exist under `client/public/`).
- **Prerequisites:** Migration `001_destination_metadata_links.sql` must be applied, `districts` IDs referenced by the dataset must exist, and any referenced `heritage_record_id` values must already exist in `heritage_records`.
- **Command:**

  ```bash
  node server/src/scripts/importDestinations.js
  ```

*(Note: User registration via `/api/auth/register` also requires `role_code = 'REGISTERED_USER'` in the `roles` table.)*

---

## 7. Running the Application

Run the backend and frontend development servers in **two separate terminals** from the repository root:

- **Terminal 1 — Backend API (`nodemon src/server.js`, default `http://localhost:5000`):**

  ```bash
  npm run dev:server
  ```

- **Terminal 2 — Frontend UI (`vite`, default `http://localhost:5173`):**

  ```bash
  npm run dev:client
  ```

In development, Vite listens on `http://localhost:5173` and proxies `/api/*` and `/uploads/*` requests to `http://localhost:5000` (configured in [client/vite.config.js](client/vite.config.js)).

---

## 8. Build and Tests

From the repository root:

- **Frontend production build** (runs `vite build` in `client/`):

  ```bash
  npm run build
  ```

- **Backend automated test suite** (runs `node --test tests/*.test.js` in `server/`):

  ```bash
  npm test
  ```

  Verifies environment/CORS config validation, `HS256` JWT signing and verification, live DB role refresh & account-status enforcement, Helmet security headers, `401`/`403` RBAC protection, `HttpOnly` cookie auth sessions, signed CSRF protection, and auth rate limits.

GitHub Actions CI (`.github/workflows/ci.yml`) runs `frontend-build` (`client/`) and `backend-test` (`server/` against `mysql:8.0`, loading `database/baseline/01_canonical_schema.sql`, running `npm run db:migrate`, and running `npm run seed:lookups` before `npm test`).

---

## 9. Environment and Security Notes

- **Never commit `.env` files:** `.env` and `.env.*` (except `!.env.example`) are ignored in [.gitignore](.gitignore).
- **JWT secret:** Use a strong random `JWT_SECRET` of **at least 32 characters** in production; startup logs a warning in non-test mode if `JWT_SECRET` is shorter.
- **CORS configuration:** In production (`NODE_ENV=production`), `CORS_ORIGIN` (or `CORS_ORIGINS`) **must** list explicit `http://` or `https://` origins. Wildcard `*` entries are rejected, and cross-origin requests are denied by default if `CORS_ORIGIN` is unset.
- **CSRF fallback:** If `CSRF_SECRET` is not configured, the backend derives a domain-separated HMAC-SHA256 signing key from `JWT_SECRET` automatically; setting an explicit `CSRF_SECRET` in production allows independent key rotation.
- **Frontend variables:** Never place backend secrets, database credentials, or signing keys in `client/.env` or `VITE_*` variables, as Vite bundles client environment values into browser-readable assets.

---

## 10. Troubleshooting

- **Startup fails with `JWT_SECRET environment variable is not configured`:** Ensure `server/.env` exists (copied from `server/.env.example`) and sets a non-empty `JWT_SECRET`.
- **MySQL connection fails (`GET /api/health/db` returns `500`):** Confirm MySQL 8 is running on `DB_HOST:DB_PORT`, `DB_NAME` exists, and `DB_USER`/`DB_PASSWORD` in `server/.env` are valid.
- **Registration or `seed:admin` fails (`Default user role not found` / `ADMIN role not found`):** Run `npm run seed:lookups` so the `roles` table contains `REGISTERED_USER`, `SELLER`, `GUIDE`, and `ADMIN`.
- **Port `5000` or `5173` already in use:** Stop the conflicting local process or set a different `PORT` in `server/.env` (updating [client/vite.config.js](client/vite.config.js) proxy targets if `PORT` changes from `5000`).
- **Frontend API requests fail or return `401`/`403` in development:** Verify the backend is running on `http://localhost:5000` and access the frontend via `http://localhost:5173` (or `http://127.0.0.1:5173`) so the Vite proxy and `SameSite=Lax` cookies share the browser origin.
- **Avatar and product image uploads:** Uploaded files are validated by both MIME type and magic-byte file signature, saved under `server/src/uploads` (avatars, replacing and cleaning up the previous local file) and `server/src/uploads/products` (marketplace listings, max 8 images), and served via `/uploads/*`. The base directory is kept in Git via `server/src/uploads/.gitkeep` and created automatically at runtime via `ensureUploadsDir()` in [server/src/middleware/upload.middleware.js](server/src/middleware/upload.middleware.js), while uploaded user files remain gitignored.

---

## 11. Production Build & Deployment Readiness

When preparing a production host:

1. **Frontend static build (`client/dist/`):**
   - Run `npm run build` (`vite build`) to output static production assets under `client/dist/`.
   - Serve `client/dist/` through a reverse proxy or static web server (e.g., Nginx) with **SPA history fallback routing** so deep links and page refreshes resolve to `index.html`:
     ```nginx
     location / {
       try_files $uri $uri/ /index.html;
     }
     ```
2. **Reverse proxy routing for `/api` and `/uploads`:**
   - Proxy both `/api/` and `/uploads/` traffic directly to the Express server (`http://127.0.0.1:5000`), forwarding `Host`, `X-Real-IP`, `X-Forwarded-For`, and `X-Forwarded-Proto`.
   - When Express sits behind a TLS-terminating proxy, set `TRUST_PROXY=1` (or `loopback` / up to `5` hops) in `server/.env` so `express-rate-limit` reads client IPs accurately from `X-Forwarded-For` without enabling permissive `trust proxy = true`.
3. **Production backend secrets & startup:**
   - Set `NODE_ENV=production`, a strong random `JWT_SECRET` (`>= 32` chars; optionally an explicit `CSRF_SECRET`), and explicit `CORS_ORIGIN` origins (`http://` / `https://`; wildcard `*` is rejected).
   - Start the backend process via `NODE_ENV=production npm --prefix server start`.
4. **Persistent file upload storage:**
   - User avatars are written to `server/src/uploads` (`/uploads/<filename>`) and marketplace product photos to `server/src/uploads/products` (`/uploads/products/<filename>`).
   - Mount `server/src/uploads` on durable, persistent disk storage across container rebuilds or server redeployments so uploaded user and product media are never lost.
