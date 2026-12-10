---
phase: 05-swing-trader-ux-and-decision-first-workflow
plan: 03
subsystem: tests-and-verification
tags: [vitest, ssr, regression-gate, build]
requires:
  - 05-02
provides:
  - Pure unit test suite tests/desk.test.ts covering all src/lib/desk.ts exports
  - Updated SSR contract suite tests/editorial-views.test.ts for TopNav, DeskView, PositionDrawer, BatchQuotePanel, RebalanceView, and VaultView
  - Passing full Windows regression gate (40 tests, tsc + vite build, relative assets, alert-free)
affects:
  - tests/desk.test.ts
  - tests/editorial-views.test.ts
decisions:
  - Fixed sortDeskRows undefined differenceTwd sentinel (-1) so missing-quote rows always sort after zero-drift valued rows.
metrics:
  completed_date: "2026-12-10"
---

# Phase 05 Plan 03: Domain Unit Tests, SSR Contract Tests & Regression Gate Summary

Completed Wave 3 testing and verification:

- **`tests/desk.test.ts`**: Added 7 unit test groups covering `isDateStale` (Taipei `+08:00` 3-day boundary), `buildDeskRows` & `sortDeskRows` (actionable `BUY`/`SELL` before `HOLD` even with smaller `|differenceTwd|`, descending drift, missing-quote safety), `filterDeskRows` (`TW` includes `TW` + `TWO`, `actionableOnly`), `computeDeskKpis` (single-counted cash, P&L %, drift, FX staleness), `applyTradeExecution` (weighted avg cost, buy from 0, cash sync + `1e-9` epsilon clamp, insufficient cash rejection, sell preserves cost, oversell guard, 100% sell leaves 0), and `applyBatchManualQuotes` (atomic update preserving `longTermTargetPrice`, invalid price/date rejection).
- **`tests/editorial-views.test.ts`**: Preserved the 11-parameter `FLUTED_GLASS_PRESET` lock, `RebalanceView` (`LEDGER // 02`) drift/BUY-SELL separation, and `VaultView`/`isFxStale` tests; updated `TopNav`, `DeskView`, `PositionDrawer`, and `BatchQuotePanel` SSR assertions.
- **Verification Gate**:
  - `npm.cmd test`: 5 test files passed, 40/40 tests passed (`portfolio.test.ts` 13, `history.test.ts` 4, `desk.test.ts` 7, `allocation-preview.test.ts` 10, `editorial-views.test.ts` 6).
  - `npm.cmd run build`: `tsc && vite build` exited 0 (`dist/index.html` uses relative `./assets/` paths).
  - Zero `alert(` calls in `src/`.
