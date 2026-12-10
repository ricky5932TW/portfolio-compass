---
phase: 06-simplify-ui-backend-via-investment-platform
plan: 02
subsystem: ui
tags: [react-hooks, fetch, visibility-api, localstorage]

requires:
  - phase: 06-01
    provides: Stateless quote server HTTP contract (health/quotes/resolve)
provides:
  - Typed frontend quote API client (src/lib/quoteApi.ts)
  - useQuoteSync hook: silent mount probe, 10-min auto-refresh, visibility catch-up, DEMO isolation
  - handleAddHolding(instrument, initialQuote?) live-quote upsert into realSnapshot
affects: [06-03 UI simplification]

actuals:
  tokens: 28000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - Attempt-time throttling (lastSyncAttemptMs stamped before fetch)
    - Wholesale latest-attempt errors replacement in snapshot merge

key-files:
  created:
    - src/lib/quoteApi.ts
    - src/lib/useQuoteSync.ts
    - tests/quote-api.test.ts
  modified:
    - src/App.tsx

key-decisions:
  - "mergeLiveMarketSnapshot intentionally replaces previous.errors wholesale with incoming.errors (never appends)."
  - "Auto-refresh throttle measured from last ATTEMPT time, so 429/offline failures consume the full 600_000 ms interval."
  - "handleAddHolding dual-write is ordered and non-rollback: validate -> setRealDoc -> quoteKey upsert; success still returns null."
  - "Health service rule: present-but-different service => offline; legacy no-service health body still counts online."

patterns-established:
  - "Injectable FetchLike + AbortController timeouts keep the quote client fully unit-testable offline"

requirements-completed: [D-02, D-03, D-04, D-05, D-06]

coverage:
  - id: D1
    description: "Typed quote API client with validated quotes, defensive FX merge, wholesale errors, attempt-throttle boundary"
    requirement: "D-04"
    verification:
      - kind: unit
        ref: "tests/quote-api.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "useQuoteSync wires mount probe + 10-min visibility-gated refresh with strict DEMO isolation; App upserts resolved initialQuote"
    requirement: "D-06"
    verification:
      - kind: unit
        ref: "tests/quote-api.test.ts + npm.cmd run build"
        status: pass
    human_judgment: false

duration: ~25min
completed: 2026-12-10
status: complete
---

# Phase 6: 使用投資決策平台簡化介面與後端接口 Summary

**Frontend quote sync live: typed client + `useQuoteSync` (silent probe, 10-min visibility-gated refresh, attempt-throttled) with DEMO-isolated `initialQuote` upsert — 57 Vitest tests and `tsc && vite build` green**

## Performance

- **Tasks:** 2
- **Files modified:** 4 (3 created, 1 modified)
- **Completed:** 2026-12-10

## Accomplishments
- `src/lib/quoteApi.ts`: `getQuoteApiBase`, `checkQuoteServiceHealth` (service pass-through/legacy rule), `fetchPortfolioQuotes` (market+symbol only; drops non-finite-price and currency-mismatch quotes), `resolvePortfolioSymbol`, `mergeLiveMarketSnapshot` (Map-seed order preservation, partial-FX defensive merge keeping `USD>0 && JPY>0` invariant, wholesale `errors` replacement), `shouldRunAutoRefresh` (boundary: false at attempt+599999, true at +600000), `isDemoQuoteMutationBlocked`.
- `src/lib/useQuoteSync.ts`: mount health probe (silent offline), 10-min interval + `visibilitychange` catch-up gated by `shouldRunAutoRefresh`, concurrent-request guard, `modeRef` recheck discarding post-demo-switch completions, toast precedence (429 > zero-holdings `LIVE FX UPDATED` > quote count), attempt timestamp stamped before fetch.
- `src/App.tsx`: invokes `useQuoteSync({ mode, holdings: realDoc.holdings, setRealSnapshot, showToast })`; `handleAddHolding(instrument, initialQuote?)` validates first (no writes on demo/validation failure), then `setRealDoc(candidate)`, then functional `setRealSnapshot` upsert by `quoteKey(initialQuote.market, initialQuote.symbol)` when no `manualPriceOverride` — non-rollback, `string | null` contract unchanged.

## Task Commits

1. **Task 1: Create Typed Quote API Client and Vitest Suite** - `0ea6d4b` (feat)
2. **Task 2: Create useQuoteSync Hook and Wire App.tsx** - `248b0fb` (feat)

## Files Created/Modified
- `src/lib/quoteApi.ts` - Typed health/quotes/resolve client, snapshot merge, scheduling guards
- `src/lib/useQuoteSync.ts` - React hook encapsulating probe/interval/visibility/manual refresh
- `tests/quote-api.test.ts` - 17 offline Vitest tests (health service rule, quote validation drops, FX merge, errors wholesale, throttle boundary, ordering/idempotency, e2e 429 byte-equal, resolve classification)
- `src/App.tsx` - Hook invocation + dual-write `handleAddHolding`

## Decisions Made
- Locked semantics carried from plan: wholesale `errors` replacement; attempt-time (not success-time) throttle; `service` health rule with legacy coexistence; ordered non-rollback dual-write.
- 06-02 invokes `useQuoteSync` for side effects without destructuring (noUnusedLocals); 06-03 destructures the result to pass props to DeskView/VaultView/PositionDrawer.

## Deviations from Plan
- **App.tsx commit scope:** `src/App.tsx` contained large pre-existing uncommitted Phase-5 WIP when execution began; the Task 2 commit necessarily includes that same-file WIP alongside the Phase 6 wiring (file-level atomic commit). No other files were swept in.
- None otherwise — plan executed as written.

## Issues Encountered
None. `npm.cmd test` (57 passed) and `npm.cmd run build` exit 0.

## Self-Check: PASSED
- `npm.cmd test` — 6 files, 57 tests passed (40 pre-existing + 17 new).
- `npm.cmd run build` — `tsc && vite build` exit 0, zero TS errors.
- Source locks verified: `setRealDoc(candidate)` precedes the `setRealSnapshot` upsert; `lastSyncAttemptMsRef.current = Date.now()` precedes the `fetchPortfolioQuotes` await.

## Next Phase Readiness
- 06-03 can consume `quoteServiceOnline`, `isRefreshingQuotes`, `lastQuoteSyncAt`, `quoteRateLimited`, `refreshLiveQuotes` from the hook already mounted in App.
