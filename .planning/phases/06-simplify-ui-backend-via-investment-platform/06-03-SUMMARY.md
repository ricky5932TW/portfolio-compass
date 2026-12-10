---
phase: 06-simplify-ui-backend-via-investment-platform
plan: 03
subsystem: ui
tags: [react, ssr-tests, cotton-sumi, fx, symbol-resolve]

requires:
  - phase: 06-02
    provides: useQuoteSync hook + quoteApi client + handleAddHolding dual-write
provides:
  - DeskView live status pill + one-click refresh + on-demand manual override (D-07)
  - VaultView read-only FX grid behind manual-override disclosure (D-08)
  - VaultView /api/portfolio/resolve symbol auto-fill writing live quotes (D-09)
  - PositionDrawer collapsed quick-quote override with recovery action (D-10)
  - App handlers: handleRefreshQuotes, handleClearManualFx, handleClearManualQuote, handleResolveSymbol
affects: [phase-6-verification]

actuals:
  tokens: 30000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - Optional-prop online branches (isLiveLocal = quoteServiceOnline && mode==='real') with full offline/DEMO preservation
    - Locked fxSourceLabel branch contract; Taipei-locked formatSyncTime

key-files:
  created: []
  modified:
    - src/styles.css
    - src/components/DeskView.tsx
    - src/components/VaultView.tsx
    - src/components/PositionDrawer.tsx
    - src/App.tsx
    - tests/editorial-views.test.ts

key-decisions:
  - "fxSourceLabel: online && no manual FX override => pure fx.source; every other branch preserves the legacy MANUAL FX label verbatim."
  - "App always passes onRefreshQuotes to DeskView/VaultView so GitHub Pages renders the stable offline branch from first paint (no flicker)."
  - "handleClearManualQuote re-verifies target by quoteKey(expectedMarket, expectedSymbol), including inside the functional setRealDoc updater; mismatch is a no-op plus POSITION CHANGED toast."
  - "App layer is the authoritative demo guard for onResolveSymbol (403 backstop unreachable by design via VaultView); both layers retained."

patterns-established:
  - "Online simplification hides manual forms behind override disclosures (default closed) while keeping visible 手動覆寫中 recovery bars"

requirements-completed: [D-02, D-04, D-05, D-06, D-07, D-08, D-09, D-10]

coverage:
  - id: D1
    description: "DeskView/VaultView/PositionDrawer simplify when live-online in LOCAL mode; full manual workflow preserved offline/DEMO"
    requirement: "D-07"
    verification:
      - kind: unit
        ref: "tests/editorial-views.test.ts (Phase 6 SSR its: LIVE pill/13:30/429/demo/offline-retry, fx-readonly-grid, collapsed disclosures)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Interaction backstops: repeated 一鍵更新 / stale-freshness clicks during refresh, repeated 恢復即時匯率, symbol-edit-during-resolve race"
    requirement: "D-09"
    verification:
      - kind: other
        ref: "Implemented via disabled={isRefreshingQuotes} + hook refreshingRef guard, idempotent setManualFx(null), resolvingSymbol disable + clear-resolvedInfo-on-symbol-edit; SSR cannot prove interaction timing"
        status: unknown
    human_judgment: true
    rationale: "Backstop truths require live interaction to confirm no duplicate fetch / no stale submittable preview; code guards are in place but mechanical SSR verification is impossible."

duration: ~30min
completed: 2026-12-10
status: complete
---

# Phase 6: 使用投資決策平台簡化介面與後端接口 Summary

**Online UI simplification shipped: DeskView live controls, VaultView read-only FX + symbol auto-resolve, PositionDrawer collapsed override — full regression gate green (16 Python + 60 Vitest + build)**

## Performance

- **Tasks:** 3
- **Files modified:** 6
- **Completed:** 2026-12-10

## Accomplishments
- **Styles + DeskView (D-07):** Added `.desk-quote-controls`, `.quote-status-pill` (`.is-online`/`.is-offline`/`.is-warn`), `.override-disclosure`, `.override-toggle-btn`, `.override-active-bar`, `.fx-readonly-grid`, `.resolve-row`, `.resolved-preview` in Cotton/Sumi tokens. DeskView online renders `LIVE · 10M AUTO` (or `429 RATE LIMITED · CACHE`) + Taipei `formatSyncTime` (HH:MM, `Asia/Taipei`), `一鍵更新`, `手動覆寫` — no persistent `BATCH QUOTES`; offline real renders `OFFLINE · LOCAL CACHE` + `重試連線`; stale DATA FRESHNESS click refreshes live when online.
- **VaultView (D-08/D-09):** Online Panel 01 shows read-only FX spec grid (USD/JPY/AS OF/SOURCE), `一鍵更新`, `手動覆寫中` + `恢復即時匯率` when overridden, manual FX form collapsed behind `手動覆寫匯率` (`fxOverrideOpen`, `aria-expanded` in source). Panel 02 puts SYMBOL first in `.resolve-row` with `自動解析` calling `/api/portfolio/resolve`, live-price preview with no client re-rounding, manual price behind `手動覆寫市價` toggle, and submits resolved quotes via `onAddHolding(instrument, initialQuote)` (never `manualPriceOverride`). Empty/whitespace symbol is a no-op; editing the symbol clears stale `resolvedInfo`.
- **PositionDrawer (D-10):** Online quick quote collapsed behind `手動覆寫報價 / MANUAL OVERRIDE` (`quickOverrideOpen`, reset on holding change); `手動覆寫中` + `恢復即時報價` calls `onClearManualQuote(holdingIndex, instrument.market, instrument.symbol)`.
- **App wiring:** Always passes `onRefreshQuotes={handleRefreshQuotes}` to DeskView/VaultView; `handleClearManualFx` (demo-guarded `LIVE FX RESTORED`); `handleClearManualQuote` with `quoteKey` re-verification inside the functional updater (mismatch → `POSITION CHANGED · LIVE QUOTE NOT CLEARED`, no mutation); `handleResolveSymbol` 403 demo backstop owned by the App layer.
- **Tests:** 3 new SSR `it` blocks (existing assertions untouched); full gate passes — `python -m unittest` 16 OK, `npm.cmd test` 60 passed, `npm.cmd run build` exit 0, relative `dist` assets, zero `alert(` in `src/`.

## Task Commits

1. **Task 1: Styles + DeskView Live Controls** - `aed6e3b` (feat)
2. **Task 2: VaultView + PositionDrawer Simplification + App Wiring** - `4c24d3b` (feat)
3. **Task 3: SSR Contract Tests + Regression Gate** - `35d89a4` (test)

## Files Created/Modified
- `src/styles.css` - Phase 6 live-status/disclosure/grid/preview styles (+820px collapse)
- `src/components/DeskView.tsx` - Optional live props, `formatSyncTime`, online/offline toolbar branches
- `src/components/VaultView.tsx` - Read-only FX grid + disclosure, resolve row/preview, `initialQuote` submit path, locked `fxSourceLabel`
- `src/components/PositionDrawer.tsx` - Collapsed quick-quote override + clear-quote callback (3-arg re-verified)
- `src/App.tsx` - `handleRefreshQuotes`/`handleClearManualFx`/`handleClearManualQuote`/`handleResolveSymbol` + always-pass refresh wiring
- `tests/editorial-views.test.ts` - Prior suite (previously untracked, now committed) + Phase 6 online/offline SSR assertions

## Decisions Made
- Locked `fxSourceLabel` branches, Taipei-only `formatSyncTime`, App-owned resolve guard, clear-quote re-verification, and always-pass `onRefreshQuotes` exactly per plan review dispositions.
- Additive conditional rendering (existing manual forms reused behind initial-closed disclosure state) preserves every offline/DEMO SSR assertion verbatim.

## Deviations from Plan
- `src/styles.css` and `tests/editorial-views.test.ts` commits necessarily include pre-existing uncommitted WIP in those same files (Phase-5-era styles rewrite / untracked test file) alongside Phase 6 changes — file-level atomic commits; no unrelated files swept in.
- None otherwise.

## Issues Encountered
None. Full gate green on first run.

## Self-Check: PASSED
- `python -m unittest -v tests/test_quote_server.py` — 16 tests OK.
- `npm.cmd test` — 60 passed (existing 40 + quote-api 17 + 3 new Phase 6 SSR its).
- `npm.cmd run build` — exit 0; `dist/index.html` has no root-absolute `/assets/`; zero blocking `alert(` in `src/`.

## Next Phase Readiness
- Phase 6 code-complete across 06-01→06-03; ready for phase verification. Interaction backstops (duplicate-refresh / resolve-race) are code-guarded but flagged for human judgment in coverage.
