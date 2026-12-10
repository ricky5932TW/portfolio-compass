---
phase: 01-manual-fx-rate-management
plan: 01
type: tracer
wave: 1
status: complete
completed_at: 2026-12-09T20:19:12+08:00
files_modified:
  - index.html
  - src/styles.css
  - src/lib/webglFlutedGlass.ts
  - src/components/TopNav.tsx
  - src/components/OpticalCurtain.tsx
  - src/components/HeroCover.tsx
  - src/App.tsx
---

# Plan 01-01 Summary: Tracer Slice — Paper-Stock Foundation, 670ms Optical Curtain & WebGL Fluted Glass Hero Cover

## What Was Built

- **Cotton / Sumi Paper-Stock Design System (`src/styles.css`, `index.html`)**: Replaced legacy dark dashboard styles with the 400gsm Cotton (`#ece8df`) and Sumi (`#0c0d0f`) CSS token system, fixed 6px paper grain overlay, `tabular-nums` alignment for financial metrics, 60px persistent `.top-nav`, 670ms `.optical-curtain` (`top: 60px`), `.view-layer` transitions, `.editorial-grid` (`240px 1fr`), and responsive `<= 820px` single-column rules. Updated `index.html` title and `theme-color` meta tag while preserving relative asset paths.
- **Zero-Dependency WebGL Fluted Glass Engine (`src/lib/webglFlutedGlass.ts`)**: Exported frozen 11-parameter `FLUTED_GLASS_PRESET`, `drawPortfolioCoverPoster` (`1600x1000` offscreen 2D canvas reflecting live portfolio valuation, top 3 holdings, compass crosshair, and active mode), and `mountFlutedGlassEngine` with 4-octave 2D fBM rib warp, 14-node async fluid trail (`u_trail[14]`), 9-tap anisotropic Gaussian frost blur, opening breath wave, DPR cap (`<= 2`), 2D fallback, and `setActive(false)` rAF pause.
- **Persistent Shell & 5-Route Optical Curtain Router (`src/components/TopNav.tsx`, `src/components/OpticalCurtain.tsx`, `src/components/HeroCover.tsx`, `src/App.tsx`)**: Implemented fixed 60px `TopNav` (`HOLDINGS`, `REBALANCE`, `VAULT`, and `STOCK: COTTON` / `STOCK: SUMI`), `OpticalCurtain`, interactive `HeroCover` (pointer/touch contact, `Space` / `BREATH` replay, wheel `deltaY > 28` to enter), and refactored `App.tsx` with the 320ms detach + 350ms settle transition router, `portfolio-compass:paper-stock` persistence, and preserved `localStorage` portfolio/snapshot/history logic.

## Verification

- `npm.cmd test`: 3 test files, 27 tests passed (exit 0).
- `npm.cmd run build`: `tsc && vite build` succeeded cleanly (35 modules transformed, exit 0).

## Deviations

- Removed unused default `React` imports in `TopNav.tsx`, `OpticalCurtain.tsx`, and `HeroCover.tsx` to satisfy `tsc` (`TS6133`).
