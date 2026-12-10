---
phase: 07-readme
plan: 01
subsystem: ui
tags: [svg, branding, cotton-sumi, opengraph, favicon, vite, static-assets]

# Dependency graph
requires:
  - phase: 05-swing-trader-ux-and-decision-first-workflow
    provides: Canonical Cotton & Sumi design tokens in src/styles.css and index.html theme-color #ece8df
provides:
  - Redesigned 1200x630 Cotton & Sumi OpenGraph social card (social-card.svg and public/social-card.svg)
  - Redesigned 64x64 Cotton geometric-compass favicon (favicon.svg and public/favicon.svg)
  - Verified Vite static asset emission to dist/social-card.svg and dist/favicon.svg matching index.html metadata
affects: [07-02, README.md, github-pages-deploy]

# Actuals (#2632)
actuals:
  tokens: 2924
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 4197b5852fc22b84b4c23b3eb0f748217187763a
plan_head_after: 37143775853bac4b50bdcee72c10ece584b0acb8

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Dual root + public/ SVG placement verified by SHA-256 hash equality against dist/ output"
    - "Static-only SVG authoring (zero script, foreignObject, event handlers, or external URLs)"

key-files:
  created:
    - public/social-card.svg
    - public/favicon.svg
  modified:
    - social-card.svg
    - favicon.svg

key-decisions:
  - "Dual root + public/ byte-identical placement keeps GitHub README root links working while ensuring Vite copies ./social-card.svg and ./favicon.svg verbatim into dist/"
  - "No edit needed to index.html because theme-color (#ece8df), og:image (./social-card.svg), twitter:card (summary_large_image), icon (./favicon.svg), and og:title/og:description already aligned"

patterns-established:
  - "Cotton SVG Palette: #ece8df paper ground, #e4dfd4 layered surface, #141413 ink, rgba(20,20,19,0.56) muted ink, rgba(20,20,19,0.14) 1px architectural rules, #b83218 vermilion accent"

requirements-completed: [D-01, D-02, D-03, D-04]

coverage:
  - id: D1
    description: "Redesigned 1200x630 Cotton social-card.svg at root and public/ emitted byte-identically to dist/social-card.svg with zero legacy colors or active SVG elements"
    requirement: "D-03"
    verification:
      - kind: other
        ref: "npm.cmd run build + SHA-256 hash equality (339702746DF8024EFA79E436CA9A6A98BE5A03342A58BED51E82986E92ECDC2B) + static-only regex check"
        status: pass
    human_judgment: false
  - id: D2
    description: "Redesigned 64x64 Cotton geometric-compass favicon.svg at root and public/ emitted byte-identically to dist/favicon.svg with zero legacy colors or active SVG elements"
    requirement: "D-04"
    verification:
      - kind: other
        ref: "npm.cmd run build + SHA-256 hash equality (B2AAEE6C8EB4E1D77F73DF4E225D39F2ED0158515CBF6790DF39FCFC1078DA1A) + static-only regex check"
        status: pass
    human_judgment: false
  - id: D3
    description: "index.html metadata consistency confirmed (#ece8df, ./social-card.svg, ./favicon.svg, summary_large_image) and full Vitest suite passes with zero regressions"
    requirement: "D-02"
    verification:
      - kind: unit
        ref: "npm.cmd test (6 test files, 60 tests passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Visual composition of social-card.svg (1200x630) and 16x16 tab legibility of favicon.svg match Cotton & Sumi brand aesthetic"
    requirement: "D-01"
    verification: []
    human_judgment: true
    rationale: "Visual aesthetic balance and 16x16 browser-tab legibility require human visual inspection."

# Metrics
duration: 3min
completed: 2026-12-10
status: complete
---

# Phase 7 Plan 01: Brand SVG Redesign & Vite Dist Emission Summary

**Redesigned Cotton & Sumi `social-card.svg` (1200×630) and geometric-compass `favicon.svg` (64×64) with byte-identical `public/` copies verified through `vite build` into `dist/`**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-10T07:31:05Z
- **Completed:** 2026-12-10T07:34:00Z
- **Tasks:** 2
- **Files modified:** 4 (`social-card.svg`, `public/social-card.svg`, `favicon.svg`, `public/favicon.svg`)

## Accomplishments
- Replaced legacy Deep-Sea-Blue `social-card.svg` with a 1200×630 Cotton paper (`#ece8df` / `#e4dfd4`) editorial layout featuring 1px architectural grid lines (`rgba(20,20,19,0.14)`), `#141413` typography (`PORTFOLIO COMPASS`, `持倉羅盤`, `看懂配置，讓每一步更有方向。`), vermilion `#b83218` seal & needle, and `tabular-nums` mono market/currency strip.
- Replaced legacy `favicon.svg` with a minimal 64×64 Cotton paper geometric compass (`#ece8df` ground, 1px `#141413` ring + cardinal ticks, bold filled `#b83218` / `#141413` diamond needle).
- Added byte-identical `public/social-card.svg` and `public/favicon.svg` (leaving `public/promo/` untouched) so `vite build` emits both `./social-card.svg` and `./favicon.svg` verbatim into `dist/` alongside Vite's hashed asset copies.
- Confirmed `index.html` head metadata (`theme-color` `#ece8df`, `og:image` `./social-card.svg`, `twitter:card` `summary_large_image`, `icon` `./favicon.svg`, and `og:title`/`og:description`) required no edits.

## Task Commits

Each task was committed atomically:

1. **Task 1: Social Card End-to-End — Cotton SVG Source to Verified dist/ Emission** - `ddb7e32` (feat)
2. **Task 2: Favicon Redesign, public/ Placement, and index.html Metadata Consistency** - `3714377` (feat)

## Files Created/Modified
- `social-card.svg` - Rewritten 1200×630 Cotton & Sumi OpenGraph card at repo root (README banner source for Plan 07-02).
- `public/social-card.svg` - Byte-identical copy (`SHA-256: 339702746DF8024EFA79E436CA9A6A98BE5A03342A58BED51E82986E92ECDC2B`) emitted verbatim to `dist/social-card.svg`.
- `favicon.svg` - Rewritten 64×64 Cotton geometric-compass icon at repo root.
- `public/favicon.svg` - Byte-identical copy (`SHA-256: B2AAEE6C8EB4E1D77F73DF4E225D39F2ED0158515CBF6790DF39FCFC1078DA1A`) emitted verbatim to `dist/favicon.svg`.

## Decisions Made
- Placed byte-identical copies in `public/` rather than changing `vite.config.ts` so both root README links and `./social-card.svg` / `./favicon.svg` URLs in `dist/` resolve cleanly without build-plugin complexity.
- Left `index.html` unmodified after verifying all metadata attributes already matched the Cotton palette and asset paths.

## Deviations from Plan

None - plan executed exactly as written. (During Task 2 hash verification, normalized `favicon.svg` line endings to match `public/favicon.svg` LF bytes via `Copy-Item` before committing so all three SHA-256 hashes matched identically.)

## Issues Encountered
- Initial `favicon.svg` write retained existing CRLF line endings from the legacy file while `public/favicon.svg` was created with LF, causing a transient SHA-256 mismatch (`B864C8DB...` vs `B2AAEE6C...`); resolved by syncing `public/favicon.svg` to `favicon.svg` before re-running `npm.cmd run build` and `npm.cmd test`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `social-card.svg` is ready to be embedded as the top banner in `README.md` in Plan 07-02.
- `dist/social-card.svg` and `dist/favicon.svg` emission is verified; Plan 07-02 can proceed with Demo-mode Playwright captures (`artifacts/ui-desktop.png`, `artifacts/ui-mobile.png`) and the `README.md` rewrite.

## Self-Check: PASSED

- Verified `social-card.svg`, `public/social-card.svg`, `dist/social-card.svg`, `favicon.svg`, `public/favicon.svg`, and `dist/favicon.svg` exist and match SHA-256 hashes.
- Verified commits `ddb7e32` and `3714377` exist in `HEAD` history.
- Verified `npm.cmd run build` (`tsc && vite build`) and `npm.cmd test` (`6 files, 60 tests`) pass after final file edits.

---
*Phase: 07-readme*
*Completed: 2026-12-10*
