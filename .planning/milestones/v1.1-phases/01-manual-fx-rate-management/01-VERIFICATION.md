---
phase: 01-manual-fx-rate-management
verified: 2026-12-09T21:18:00+08:00
status: passed
score: 8/8 must-haves verified
---

# Phase 01 Verification Report — ATELIER KŌ × PERSONAL ARCHIVE Aesthetic UI/UX & Manual FX

**Status:** passed

## Automated Gates Executed

1. `npm.cmd test` (`vitest run`):
   - `tests/portfolio.test.ts` (13 passed)
   - `tests/history.test.ts` (4 passed)
   - `tests/allocation-preview.test.ts` (10 passed)
   - `tests/editorial-views.test.ts` (5 passed)
   - Total: 4 files, 32 passed, 0 failed.
2. `npm.cmd run build` (`tsc && vite build`):
   - TypeScript strict check + Vite 6.4.4 build succeeded (41 modules transformed, `dist/index.html` and hashed assets generated, exit 0).
3. GitHub Pages relative asset path check (`Select-String -Path dist/index.html -Pattern '="/assets/' -Quiet`):
   - Passed (no root-absolute `="/assets/` references).
4. Alert-free UI check (`Select-String` `\balert\s*\(` across `src/**/*.ts, *.tsx`):
   - Passed (0 matches).

## Observable Truths Verified

- Paper-stock theme toggles between Cotton (`#ece8df`) and Sumi (`#0c0d0f`) with `localStorage` key `portfolio-compass:paper-stock`.
- Persistent 60px `.top-nav` stays fixed across the 670ms `.optical-curtain` route transition (`320ms` detach + `350ms` settle).
- Zero-dependency WebGL `HeroCover` locks all 11 parameters of `FLUTED_GLASS_PRESET` and pauses its `rAF` loop off the `cover` route.
- Inner monograph views (`HoldingsView`, `HoldingDetailView`, `RebalanceView`, `VaultView`) preserve `differenceTwd = currentValueTwd - targetAmountTwd`, separate rebalance actions from P&L, and support manual `USD/TWD` & `JPY/TWD` FX rates (`portfolio-compass:manual-fx`) with `MANUAL FX` source labels and >3-day stale warnings.
