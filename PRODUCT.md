# Product: Heritage of Bangladesh

## Purpose
Heritage of Bangladesh is a living digital heritage archive and travel companion uniting historic monuments, rivers, living crafts, regional traditions, a 64-district interactive atlas, an artisan marketplace, verified local guides, and community field notes.

## Audiences
- **Explorers & Travelers:** Discover heritage sites by division, district, or category, log visited districts in a personal 64-district travel passport, and connect with verified local guides.
- **Readers & Researchers:** Browse structured historical records with attribution, cross-linked destinations, and bilingual English/Bengali typography.
- **Artisans, Guides & Moderators:** Submit and manage artisan listings, guide profiles, orders, heritage records, and community moderation inside dedicated role-gated workspaces.

## Core Surfaces
- **Home (`/`):** Full-bleed category-cycling background hero, marquee highlights, editorial introduction, divisions bento grid, categories index, featured carousel, inline archive search, recently added records, national statistics, and compact auto-advancing section rail.
- **Archive & Atlas (`/explore`, `/heritage/:id`, `/discover/:divisionSlug`, `/destinations`, `/destinations/:slug`):** Searchable, URL-synced heritage archive (`?q=`, `?category=`, `?division=`, `?sort=`) and 64-district GeoJSON map explorer.
- **Marketplace (`/marketplace`, `/marketplace/:slug`, `/cart`, `/checkout`, `/orders`):** Regional craft listings, cart, checkout, order tracking, and seller dashboard.
- **Guides & Community (`/guides`, `/community`, `/community/members/:id`):** Verified guide directory, traveler discussions, and member profiles.
- **Member & Admin Workspaces (`/profile`, `/profile/visited`, `/admin`, `/admin/heritage`):** Profile editing with avatar upload, 64-district travel passport, and role-gated CRUD/review consoles.

## Non-Negotiable Constraints
- Keep `/api/*` contracts, cookie authentication, `X-CSRF-Token` handling, `FormData` uploads, pagination, and URL query syncing intact.
- Never rename or delete assets in `client/public/images/` or `client/public/geo/` (`district-mapping.json` remains UTF-8 without BOM with original spellings).
- Support Bengali script cleanly: never split Bengali words into individual characters, apply generous line heights (`1.25–1.85`), and keep `letter-spacing: 0`.
- Support `375px` to `1440px+` with zero horizontal overflow, visible focus rings, and full `prefers-reduced-motion` compliance.
