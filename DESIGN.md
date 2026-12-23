---
name: Heritage of Bangladesh
description: Archival Editorial Identity uniting Sundarbans deep forest greens, warm ivory parchment, antique brass gold, and terracotta accents.
colors:
  sundarbans-deep: "#14332a"
  forest-moss: "#1e463a"
  deep-canopy-dark: "#071410"
  archival-ivory: "#f6f2ea"
  warm-parchment: "#ede6d8"
  loom-linen: "#e4dac9"
  antique-gold: "#b08d4c"
  brass-gold-dark: "#c9a252"
  terracotta: "#a84a2f"
  terracotta-dark: "#df7d5c"
  ink-primary: "#1c1f1d"
  ink-secondary: "#575b56"
  ink-muted: "#666963"
  border-hairline: "#d5ccb9"
  border-dark: "#27453b"
  status-verified: "#2e6b4e"
  status-caution: "#945920"
  status-critical: "#99332b"
typography:
  display:
    fontFamily: "'Cormorant Garamond', 'Noto Serif Bengali', Georgia, serif"
    fontSize: "4.5rem"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "'Cormorant Garamond', 'Noto Serif Bengali', Georgia, serif"
    fontSize: "3.25rem"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "'Cormorant Garamond', 'Noto Serif Bengali', Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "'Plus Jakarta Sans', 'Noto Sans Bengali', system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
  mono:
    fontFamily: "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.06em"
rounded:
  sharp: "2px"
  pill: "999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2.5rem"
  section: "4rem"
components:
  button-brand:
    backgroundColor: "{colors.sundarbans-deep}"
    textColor: "{colors.archival-ivory}"
    rounded: "{rounded.sharp}"
    padding: "12px 24px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.sharp}"
    padding: "12px 24px"
---

# Design System: Heritage of Bangladesh

## Overview
**Creative North Star: "The Living Monograph"**

Heritage of Bangladesh pairs museum-grade editorial restraint with responsive motion. In light mode it reads like warm archival paper bound with fine brass rules; in dark mode it deepens into Sundarbans canopy green lit by antique gold and terracotta accents. Motion serves orientation and atmosphere—never ornament—using exponential ease-out curves, lazy `domMax` features, and full `prefers-reduced-motion` support.

**Key Characteristics:**
- Dual theme via `[data-theme="dark"]` with an anti-flash boot script in `client/index.html` and persisted `localStorage` toggle.
- Bilingual typographic pairing (Cormorant Garamond / Plus Jakarta Sans with Noto Serif / Sans Bengali).
- Hairline-bordered sharp editorial plates (`2px` radius) contrasted with pill navigation/search triggers (`999px`).
- Fine-pointer hover spotlights, spring-driven counters, `layoutId` active pills, and offscreen-paused ambient animation.

## Colors
Muted earthen neutrals anchor both themes so photography and cultural accents carry visual weight.

### Primary & Accents
- **Sundarbans Deep** (`#14332a`): Brand actions, dark headers, footer anchor, and active pill fill in light mode.
- **Antique Gold / Brass Gold** (`#b08d4c` light / `#c9a252` dark): Focus rings on dark surfaces, active indicators, hairline highlights, and spotlight sheen.
- **Terracotta** (`#a84a2f` light / `#df7d5c` dark): Interactive emphasis, editorial links, and focus outlines in light mode.

### Neutral Surfaces
- **Archival Ivory** (`#f6f2ea`) / **Deep Canopy** (`#071410`): Primary page canvases.
- **Warm Parchment** (`#ede6d8`) / **Canopy Surface** (`#0f241d`): Elevated cards, forms, and filter panels.
- **Loom Linen** (`#e4dac9`) / **Deep Moss** (`#142c24`): Image mats, skeletons, and subtle hover tints.

## Typography
**Display:** `Cormorant Garamond`, `Noto Serif Bengali`, Georgia, serif  
**Body:** `Plus Jakarta Sans`, `Noto Sans Bengali`, system-ui, sans-serif  
**Label-Mono:** `IBM Plex Mono`, ui-monospace, monospace (reserved for coordinates, dates, counters, and archive metadata)

### Hierarchy
- **Display** (`2.625rem` mobile → `4.5rem` desktop, weight `500`, line-height `1.05`).
- **Headline / H1** (`2.125rem` → `3.25rem`, weight `500`, line-height `1.1`).
- **H2** (`1.75rem` → `2.25rem`, weight `500`, line-height `1.18`).
- **H3** (`1.3125rem` → `1.5rem`, weight `600`, line-height `1.25`).
- **Body** (`0.9375rem` → `1rem`, line-height `1.7`, max measure `65ch`).
- **Bengali overrides** (`:lang(bn)`, `.hb-bn`): `letter-spacing: 0 !important`, `text-transform: none !important`, line-height `1.25` display / `1.35` heading / `1.85` body.

## Layout
- Mobile-first container capped at `1360px` (`--hb-container-max`) with responsive horizontal margins (`20px` mobile → `28px` at `640px` → `32px` at `768px` → `48px` at `1024px`).
- Sticky navigation height: `64px` mobile, `80px` desktop (`--hb-nav-height`).
- Consistent `4px` / `8px` spacing scale (`--hb-space-1` through `--hb-space-36`).

## Elevation & Depth
Structural hairline borders do most of the separation, paired with subtle offset ambient shadows on hover and floating surfaces (`--hb-shadow-card`, `--hb-shadow-hover`, `--hb-shadow-overlay`). Dark mode lowers surface luminance and increases shadow opacity for clean separation without glowing halos.

## Shapes
- **Editorial plates & forms:** Sharp `2px` corners (`--hb-radius-sharp`).
- **Search pills, status chips & compact scroll rail:** Full `999px` pill radius.

## Components
- **Motion Primitives (`client/src/components/motion/`):** `ArchivalBlurText` (word-level Bengali-safe reveal), `ArchivalCountUp` (spring counter), `ArchivalSpotlightCard` (fine-pointer gold sheen), `SlidingPillTabs` (`layoutId` filter bar), `EditorialProgressBar` (global scroll rail), `CommandQuickJump` (`Ctrl+K` / `⌘K` modal palette), `ThemeToggle`, `DraggableCarousel`, and `useOffscreenPause`.
- **Home Showcase & Scroll Rail:** Full-bleed category-cycling background hero (`HeroSection`) paired with a compact bottom-right auto-advancing section pill (`HomeScrollRail`).
- **Navigation:** Frosted sticky `SiteHeader`, swipeable `MobileNavDrawer`, and `AdminLayout` with `layoutId` active pill.

## Do's and Don'ts
### Do:
- **Do** use `--hb-*` custom properties and `color-mix()` for status surfaces so both light and dark modes preserve WCAG AA contrast.
- **Do** animate Bengali text by word or line—never by individual character.
- **Do** gate hover spotlights and tilt effects behind `@media (hover: hover) and (pointer: fine)` and honor `prefers-reduced-motion`.

### Don't:
- **Don't** introduce Tailwind or hardcoded light-only hex colors inside component CSS.
- **Don't** use `motion.*` imports directly when `m.*` is available under `LazyMotion`.
- **Don't** duplicate `EditorialProgressBar` per page—it is mounted once globally inside `MainLayout` and `AdminLayout`.
