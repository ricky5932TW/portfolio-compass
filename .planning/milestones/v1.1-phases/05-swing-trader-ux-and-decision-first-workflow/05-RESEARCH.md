# Phase 5: Swing-Trader UX and Decision-First Workflow — Research

**Researched:** 2026-12-10
**Phase:** 05-swing-trader-ux-and-decision-first-workflow
**Target Workspace:** `<repo>`

---

## 1. Phase Summary & Locked Decisions

Phase 5 transforms the inner pages of Portfolio Compass (`HoldingsView`, `HoldingDetailView`, `RebalanceView`, `VaultView`) from a gallery-card showcase into a calm, decision-first workflow for swing traders (波段交易者), while preserving the full-screen WebGL `HeroCover`, 670ms `OpticalCurtain`, Cotton/Sumi paper stock system, and 100% local-first static architecture.

### Locked Decisions (from `05-CONTEXT.md`)

| ID | Area | Decision |
|---|---|---|
| **D-01** | Landing | Keep `HeroCover` (full-screen WebGL fluted glass) as default landing screen. |
| **D-02** | Navigation | Consolidate inner pages into 3 routes: `DESK` (decision home + holdings table), `LEDGER` (whole-share rebalance breakdown + Taipei daily snapshots), `VAULT` (cash, FX, add holding, JSON backup). |
| **D-03** | Detail UX | Clicking a holding row opens a **right-side Slide-over Drawer** with details & forms, keeping the main table in place for rapid multi-position review. |
| **D-04** | Mode Indicator | Persistent `LOCAL / DEMO` toggle in `TopNav` so active data mode is always visible. |
| **D-05** | Aesthetic | Preserve Phase 1 Cotton/Sumi paper stock tokens and `1px solid var(--line)` architectural grid; replace 2-column thumbnail gallery with a scannable typographic decision table. |
| **D-06** | Optical Restraint | Keep WebGL `HeroCover` and 670ms `OpticalCurtain`; **remove** fluted frost veils (`.thumb-flute-veil`) from inner holdings table so numbers are immediately legible. |
| **D-07** | P&L Color Mode | Support Taiwan (red-up / green-down) and International (green-up / red-down) unrealized P&L color modes persisted to `localStorage`, strictly decoupled from rebalance action colors (blue `BUY` / amber `SELL`). |
| **D-08** | Mobile Density | At 360px–390px widths, transform the decision table into compact single-column decision rows (2–3 lines: symbol/name, action badge, drift & P&L) with zero horizontal scroll. |
| **D-09** | KPI Strip | Add a 4-cell KPI strip at the top of `DESK`: (1) Total Assets + Total Unrealized P&L %, (2) Actionable Rebalance Count + Total Abs Drift TWD, (3) Cash Level Actual vs Target %, (4) Stale Quote/FX Alert. |
| **D-10** | Table Sort & Filter | Default sort: actionable (`BUY`/`SELL` before `HOLD`) → descending `|differenceTwd|`. Provide market filter (`ALL`/`TW`/`US`/`JP`) and `ACTIONABLE ONLY` toggle. |
| **D-11** | Desktop Columns | Keep desktop table to 4 clean columns: Instrument (symbol/name/market) \| Market Value & Unrealized P&L % \| Actual / Target Weight \| Whole-Share Action (`BUY`/`SELL`/`HOLD` + shares). Secondary metrics (`averageCost`, `longTermTargetPrice`, `targetPriceGapPct`, `targetPriceGapFromCostPct`) live in the slide-over drawer. |
| **D-12** | Schema Compatibility | Keep existing `Instrument` schema unchanged (do **not** add `stopLossPrice` or `thesis`); reuse `longTermTargetPrice` for JSON backup backward compatibility. |
| **D-13** | Dual Quote Update | Support single-holding quick price edit inside the drawer **and** a `DESK` batch quote update panel (update multiple holding prices + as-of date in one pass). |
| **D-14** | Trade Logger | Built-in Buy/Sell trade execution form in the drawer: enter shares & execution price → auto-recompute total shares & weighted average cost (buy = weighted average; sell = keep average cost, guard against overselling), with optional cash reserve sync for the holding's currency. |
| **D-15** | Stale Warnings | Flag quotes or FX rates older than 3 days in the `DESK` KPI strip and on affected holding rows; clicking jumps to the Batch Quote Panel or `VAULT` FX panel. |
| **D-16** | Demo Read-Only | In `DEMO` mode, `DESK`, filters, drawer, and `LEDGER` are fully inspectable, but all edit/quote/trade actions are locked read-only with a one-click CTA to switch to `LOCAL` mode. |

### Hard Project Constraints (`GEMINI.md` & `01-CONTEXT.md`)
- **100% client-side `localStorage`**: zero backend, zero remote telemetry, zero external 3D/chart/UI libraries (only `react` and `react-dom` in `dependencies`).
- **Domain Invariant**: `differenceTwd = currentValueTwd - targetAmountTwd` (`> 0` = overallocated/`SELL`, `< 0` = underallocated/`BUY`).
- **Visual Discipline**: No rounded drop-shadows, no dark-neon glows, `tabular-nums` on all monetary/weight/share figures, `1px solid var(--line)` borders.
- **Verification**: Must pass `npm.cmd test` (Vitest) and `npm.cmd run build` (`tsc && vite build`) on Windows PowerShell.

---

## 2. Codebase Inventory & Existing Patterns

### Core Files
| File | Lines | Current Role & Phase 5 Impact |
|---|---|---|
| `src/App.tsx` | 671 | Root state, `localStorage` persistence, 670ms `OpticalCurtain` router (`cover`/`holdings`/`detail`/`rebalance`/`vault`), CRUD & JSON import/export handlers. **Refactor** routes to `cover`/`desk`/`ledger`/`vault`, add `drawerHoldingIdx`, `pnlColorMode`, batch quote handler, and trade execution handler. |
| `src/lib/portfolio.ts` | 296 | Pure valuation engine (`evaluatePortfolio`, `validatePortfolioDocument`, `recommendWholeShareTrade`, `createManualQuote`, `targetPriceGapPct`, `targetPriceGapFromCostPct`, `MARKET_CURRENCY_MAP`). **Preserve** all invariants; optionally add pure trade-execution and staleness/sorting helpers in `src/lib/portfolio.ts` or a dedicated `src/lib/desk.ts`. |
| `src/lib/history.ts` | 83 | Taipei-date `DailySnapshot` builder (`taipeiDate`, `buildDailySnapshot`, `upsertDailySnapshot`, `parseDailyHistory`). No breaking changes needed. |
| `src/lib/webglFlutedGlass.ts` | — | Native WebGL fluted glass shader + locked 11-parameter `FLUTED_GLASS_PRESET`. **Do not alter preset.** |
| `src/components/HeroCover.tsx` | 166 | Full-screen WebGL landing cover. Update `onEnterHoldings` callback wiring in `App.tsx` to `navigate('desk')`. |
| `src/components/OpticalCurtain.tsx` | 14 | 670ms route transition overlay (`top: 60px`). **Preserve unchanged.** |
| `src/components/TopNav.tsx` | 66 | Fixed 60px header. Update `AppRoute` to `'cover' \| 'desk' \| 'ledger' \| 'vault'`, nav labels to `DESK` / `LEDGER` / `VAULT`, add persistent `LOCAL / DEMO` toggle (D-04) and P&L color mode toggle (D-07). |
| `src/components/HoldingsView.tsx` | 221 | Currently 2-col thumbnail gallery with `.thumb-flute-veil`. **Replace/evolve** into `DeskView.tsx` (4-cell KPI strip + filters + batch quote trigger + 4-col decision table + mobile compact rows). |
| `src/components/HoldingDetailView.tsx` | 449 | Currently full-page view with scroll-driven fluted banner. **Replace/refactor** into `PositionDrawer.tsx` (right slide-over drawer with full metrics, target-price gap, quick quote edit, Buy/Sell trade logger, full edit form, and inline confirm delete). |
| `src/components/RebalanceView.tsx` | 236 | Accordion list of whole-share rebalance calculations + Taipei daily snapshots. **Evolve** into `LEDGER` view; wire row action button to open `PositionDrawer` directly. |
| `src/components/VaultView.tsx` | 586 | Centralized FX rates (`isFxStale`), Add Holding, Cash Reserves, Mode & JSON Backup. Keep intact; add section `id="vault-fx"` (or ref) for direct jump from `DESK` stale FX alert, and optional `longTermTargetPrice` field in Add Holding. |
| `src/components/Toast.tsx` | 20 | Lightweight bottom-center monospace toast. Reuse for batch quote save, trade execution, mode switch, and P&L toggle feedback. |
| `src/styles.css` | 1038 | Pure CSS custom properties (Cotton & Sumi), 1px architectural grid, responsive `@media (max-width: 820px)`. Extend with P&L semantic tokens, KPI strip, decision table, mobile decision rows, slide-over drawer, and batch quote panel styles. |
| `tests/editorial-views.test.ts` | 261 | SSR (`renderToStaticMarkup`) + unit tests for Phase 1 views & `FLUTED_GLASS_PRESET`. Must be updated for Phase 5 routes/components while keeping `FLUTED_GLASS_PRESET` and `isFxStale` assertions green. |

### Existing `localStorage` Keys
- `portfolio-visualizer-v1:portfolio` — `PortfolioDocument` (real mode)
- `portfolio-visualizer-v1:market` — `MarketSnapshot` (real mode)
- `portfolio-visualizer-v1:history` — `DailySnapshot[]` (real mode)
- `portfolio-visualizer-v1:market-minimum-shares` — `MarketMinimumShares`
- `portfolio-compass:paper-stock` — `'cotton' | 'sumi'`
- `portfolio-compass:manual-fx` — `FxRates` (`STORAGE_MANUAL_FX`)
- **New in Phase 5:** `portfolio-compass:pnl-color-mode` — `'tw' | 'intl'` (default `'tw'`, since UI copy & primary audience are Traditional Chinese / Taiwan investors). Do **not** delete UI preference keys (`paper-stock`, `pnl-color-mode`) in `handleClearLocalData`.

### Existing CSS Tokens (`src/styles.css` lines 1–28)
- Cotton (`:root`): `--bg: #ece8df`, `--bg-elev: #e4dfd4`, `--ink: #141413`, `--ink-muted: rgba(20, 20, 19, 0.56)`, `--line: rgba(20, 20, 19, 0.14)`, `--panel: rgba(236, 232, 223, 0.84)`, `--accent: #b83218`, `--action-buy: #1e3a5f`, `--action-sell: #9a5b13`.
- Sumi (`body.sumi`): `--bg: #0c0d0f`, `--bg-elev: #14161a`, `--ink: #efece6`, `--ink-muted: rgba(239, 236, 230, 0.54)`, `--line: rgba(239, 236, 230, 0.14)`, `--panel: rgba(12, 13, 15, 0.84)`, `--accent: #df5b38`, `--action-buy: #5b8ec9`, `--action-sell: #d99b43`.

---

## 3. Technical Recommendations & Architecture

### 3.1 Route & Drawer State Architecture (`src/App.tsx`)
- Narrow `AppRoute` in `TopNav.tsx` to `'cover' | 'desk' | 'ledger' | 'vault'`.
- Replace `activeDetailIdx` + `#view-detail` route with `drawerHoldingIdx: number | null` state at `App.tsx` level:
  - Opening a row in `DESK` or `LEDGER` sets `drawerHoldingIdx` directly (no 670ms `OpticalCurtain` transition needed — keeps table context visible per D-03).
  - Navigating between top-level routes (`cover`/`desk`/`ledger`/`vault`) closes the drawer (`setDrawerHoldingIdx(null)`).
  - Deleting a holding in the drawer closes the drawer cleanly.
  - Switching `LOCAL`/`DEMO` closes the drawer (or resets `drawerHoldingIdx` to `null`) so an out-of-bounds index from `DEMO_DOC` cannot reference a missing `realDoc` item.

### 3.2 Pure Domain Helpers (Recommended: `src/lib/desk.ts`)
Extracting pure functions keeps business logic 100% unit-testable in Vitest without DOM dependencies:

1. **Date Staleness (`isDateStale`)**:
   - Extract `isDateStale(asOf?: string, nowMs = Date.now(), maxAgeDays = 3): boolean` using the exact Taipei-offset parsing logic currently in `VaultView.tsx:12-20` (`Date.parse(`${trimmed}T00:00:00+08:00`)`).
   - Keep `export function isFxStale(asOf?: string, nowMs = Date.now()): boolean` in `VaultView.tsx` delegating to `isDateStale` for backward compatibility.
   - Use `isDateStale(item.quote?.asOf, nowMs)` for holding quotes and `isDateStale(fx?.asOf, nowMs)` for FX rates (only count FX as stale/required when the portfolio actually holds foreign currency positions or foreign cash, OR always show FX staleness when `fx` is configured/required).

2. **Desk Row Model & Sorting (`buildDeskRows`, `sortDeskRows`)**:
   - For each `HoldingValuation` at `originalIndex`:
     - Compute `trade = recommendWholeShareTrade(item.differenceNative, item.quote?.price, minimumShares)`.
     - Derive `action: 'BUY' | 'SELL' | 'HOLD'` (`action !== 'HOLD'` iff `item.differenceTwd !== undefined && trade !== null && trade.shares > 0`).
     - Derive `isQuoteStale = item.instrument.quantity > 0 && (!item.quote || isDateStale(item.quote.asOf))`.
   - **Default Sort (D-10)**:
     1. Actionable (`action !== 'HOLD'`) before non-actionable (`action === 'HOLD'`).
     2. Descending `Math.abs(item.differenceTwd ?? -1)` (positions with missing valuation sort after priced actionable items).
     3. Stable tie-breaker: `originalIndex`.
   - **Filters (D-10)**:
     - Market filter: `'ALL' | 'TW' | 'US' | 'JP'`, where `'TW'` matches `market === 'TW' || market === 'TWO'` (preserving `HoldingsView.tsx:51`).
     - `actionableOnly: boolean`: keeps only `action === 'BUY' || action === 'SELL'`.

3. **KPI Summary Aggregation (`computeDeskKpis`)**:
   - **Total Assets & P&L %**: `valuation.totalAssetsTwd`, `valuation.totalUnrealizedPlTwd`, and `totalUnrealizedPlPct = totalCostBasisTwd > 0 ? (totalUnrealizedPlTwd / totalCostBasisTwd) * 100 : undefined`.
   - **Rebalance Queue**: `actionableCount` and `totalAbsDriftTwd = sum(|row.differenceTwd|)` across holdings (or across actionable holdings — show total portfolio abs drift consistent with `RebalanceView.tsx:63-66`).
   - **Cash Level**: `actualCashPct = totalAssetsTwd > 0 ? (totalCashTwd / totalAssetsTwd) * 100 : undefined` vs `valuation.cashTargetWeightPct`.
   - **Data Freshness**: count of stale/missing quotes (`staleQuoteCount`) + `fxStale` boolean (`needsFx && (!fx || isDateStale(fx.asOf))`). Clicking opens Batch Quote Panel if `staleQuoteCount > 0`, otherwise navigates to `VAULT` (`#vault-fx`).

4. **Trade Execution Engine (`applyTradeExecution`)** (D-14):
   - Input: `{ doc: PortfolioDocument, holdingIndex: number, side: 'buy' | 'sell', shares: number, price: number, syncCash: boolean }`.
   - Validation:
     - `shares > 0` and finite; `price > 0` and finite.
     - If `side === 'sell'` and `shares > holding.quantity` → return error `'賣出股數不可超過目前持有股數。'` (no overselling).
     - Currency = `MARKET_CURRENCY_MAP[holding.market]`, `notional = shares * price`.
     - If `side === 'buy'` and `syncCash` and `doc.cash[currency] < notional` → return error `'對應幣別現金不足，請先補充現金或取消勾選「同步調整現金」。'` (preserves `validatePortfolioDocument` invariant `cash[currency] >= 0` without silently losing cash accuracy).
   - Calculation:
     - **Buy**:
       - `nextQuantity = holding.quantity + shares`
       - `nextAverageCost = (holding.quantity * holding.averageCost + shares * price) / nextQuantity`
       - `nextCash = syncCash ? doc.cash[currency] - notional : doc.cash[currency]`
     - **Sell**:
       - `nextQuantity = holding.quantity - shares`
       - `nextAverageCost = holding.averageCost` (strictly unchanged per D-14)
       - `nextCash = syncCash ? doc.cash[currency] + notional : doc.cash[currency]`
   - Run `validatePortfolioDocument(nextDoc)` before committing.

5. **Batch Quote Update Handler (`applyBatchManualQuotes`)** (D-13):
   - Accepts array/map of `{ holdingIndex: number, price: number }` + `asOf: string`.
   - Validates each changed/entered price with `createManualQuote(h.market, h.symbol, price, asOf)`.
   - Updates `manualPriceOverride` on each modified `Instrument` in `realDoc.holdings` in a single atomic `setRealDoc` call (triggering one re-evaluation and one Taipei daily snapshot upsert).

### 3.3 P&L Color Tokens & Semantic Separation (D-07)
Add archival, low-glare ink tones in `src/styles.css` that harmonize with Cotton (`#ece8df`) and Sumi (`#0c0d0f`) while remaining unmistakably distinct from `--action-buy` (`#1e3a5f` / `#5b8ec9`) and `--action-sell` (`#9a5b13` / `#d99b43`):

```css
:root {
  /* Taiwan default: red-up / green-down */
  --pnl-up: #a63429;
  --pnl-down: #24664a;
}
body.sumi {
  --pnl-up: #e06356;
  --pnl-down: #4ba87d;
}
body[data-pnl-mode="intl"] {
  --pnl-up: #24664a;
  --pnl-down: #a63429;
}
body.sumi[data-pnl-mode="intl"] {
  --pnl-up: #4ba87d;
  --pnl-down: #e06356;
}
```
- Apply `.pnl-pos { color: var(--pnl-up); }` and `.pnl-neg { color: var(--pnl-down); }` strictly to unrealized P&L values.
- Keep `.action-buy` (`var(--action-buy)`) and `.action-sell` (`var(--action-sell)`) strictly on rebalance badges and share recommendations.

### 3.4 UI Component Blueprint
- **`TopNav.tsx`**:
  - Left group: `PORTFOLIO COMPASS` brand button → vertical sep → `DESK`, `LEDGER`, `VAULT`.
  - Right group: persistent `LOCAL` / `DEMO` toggle button (visual accent border when `DEMO` is active so user never confuses demo vs local), P&L color toggle (`P&L: TW` / `P&L: INTL`), paper stock toggle (`COTTON` / `SUMI`).
  - Mobile (`<= 820px`): compact spacing/labels so all controls fit cleanly at `360px` width without horizontal overflow (e.g., abbreviate brand to `COMPASS` or hide secondary labels on `< 520px`, or stack/compact right controls).
- **`DeskView.tsx`**:
  - Demo read-only notice strip when `mode === 'demo'` with one-click `SWITCH TO LOCAL` button (D-16).
  - 4-cell KPI strip (`.kpi-strip`, 4 equal columns on desktop, 2×2 grid on tablet/mobile, `1px solid var(--line)` architectural dividers).
  - Control bar: Market filter pills (`ALL`, `TW`, `US`, `JP`), `ACTIONABLE ONLY` toggle pill, and `BATCH QUOTES` button (disabled/read-only prompt in `DEMO` mode).
  - Desktop 4-column table (`.desk-table`): clean hairline rows, `tabular-nums`, zero `.thumb-flute-veil`, hover row highlight (`var(--bg-elev)`), stale dot/tag on stale quotes, keyboard-accessible row click (`role="button"` or `<button>` inside row) opening `PositionDrawer`.
  - Mobile (`<= 820px`): CSS grid/flex card-row transformation (2–3 compact lines per holding, no `overflow-x`).
- **`PositionDrawer.tsx`**:
  - Fixed right overlay (`position: fixed; top: 60px; right: 0; bottom: 0; width: min(520px, 100vw); z-index: 50`) with subtle translucent backdrop (`z-index: 45`).
  - Closes on `Escape`, backdrop click, or `×` button.
  - Sections:
    1. Header: `MARKET · SYMBOL`, Name, current quote + source + stale badge.
    2. Key Decision Spec Grid: Current Value TWD, Weight Actual / Target, Rebalance Action (`BUY`/`SELL`/`HOLD` + shares), Unrealized P&L (TWD & % with P&L semantic color).
    3. Swing-Trader Metrics Strip: `averageCost`, `longTermTargetPrice`, `targetPriceGapPct` (vs current price), `targetPriceGapFromCostPct` (vs avg cost).
    4. Quick Quote Input: inline single-holding price + as-of date save (D-13).
    5. Quick Trade Logger (`BUY` / `SELL` segmented tab): shares, execution price, live preview of resulting shares & new average cost, `同步調整對應幣別現金` checkbox, submit button (D-14).
    6. Collapsible Full Edit & Delete: shares, target weight %, average cost, `longTermTargetPrice`, manual price override, inline delete confirmation.
    7. In `DEMO` mode: all inputs/submits disabled with a clear one-click `SWITCH TO LOCAL` banner (D-16).
- **`BatchQuotePanel.tsx`**:
  - Modal or slide-over sheet triggered from `DESK` toolbar or stale KPI card.
  - Shared `AS OF DATE` input (default `taipeiDate()`), table/list of all holdings showing current price, stale badge, and editable numeric input prefilled with current quote price.
  - Tracks dirty rows, validates positive finite numbers, and applies all modified quotes atomically.

---

## 4. Risks & Edge Cases

1. **Field Name Mismatch (`targetPrice` vs `longTermTargetPrice`)**:
   - `05-CONTEXT.md` (D-11/D-12) casually mentions `targetPrice`, whereas `src/lib/portfolio.ts:35` defines `longTermTargetPrice?: number` and `validatePortfolioDocument` (`portfolio.ts:192`) validates `entry.longTermTargetPrice`.
   - **Mitigation**: Strictly bind all UI inputs and `targetPriceGapPct` / `targetPriceGapFromCostPct` calls to `instrument.longTermTargetPrice` so zero schema changes occur and existing JSON backups import cleanly.
2. **Demo Snapshot Staleness**:
   - `DEMO_SNAPSHOT` (`src/App.tsx:60-74`) uses hardcoded `'2024-01-01'` dates, which will trigger `isDateStale > 3 days` in Demo mode.
   - **Mitigation**: Either keep `'2024-01-01'` (demonstrating stale warnings in Demo) or compute Demo `asOf` dynamically from `taipeiDate()` if a clean demo state is preferred; note in the plan so behavior is intentional and tested.
3. **Floating-Point Drift in Weighted Average Cost & Cash Sync**:
   - Repeated fractional trades can introduce IEEE-754 noise (e.g., `100.00000000000001` or `-1e-12` cash when spending exact cash balance).
   - **Mitigation**: Use an epsilon tolerance (`1e-9`) when checking `cash >= notional` and clamp tiny negative residuals (`Math.abs(nextCash) < 1e-9 ? 0 : nextCash`), rounding `nextAverageCost` only for display (or keeping standard JS finite numbers).
4. **Mobile `TopNav` Overflow at 360px**:
   - Adding `LOCAL/DEMO` + `P&L` + `STOCK` + 3 routes + brand text in a single `60px` row will exceed `360px` unless responsive rules are explicit.
   - **Mitigation**: Keep `TopNav` lean on mobile (`<= 640px`): shorten brand button or allow a compact 2-row or tight-gap header (`font-size: 9px`, `gap: 8px`), and consider placing the `P&L: TW/INTL` toggle inside `DESK` toolbar + `VAULT` (or compact icon/short pill in `TopNav`) so `DESK / LEDGER / VAULT` + `LOCAL/DEMO` + `COTTON/SUMI` never wrap awkwardly at `360px`.
5. **Existing Test Contract Breakage**:
   - `tests/editorial-views.test.ts` currently imports `HoldingsView` and `HoldingDetailView` and asserts `HOLDINGS`, `REBALANCE`, `thumb-flute-veil`, and `AIR GAP 14.0 mm`.
   - **Mitigation**: Update `tests/editorial-views.test.ts` in the same wave as the component refactor so `npm.cmd test` remains green at every commit, while preserving `FLUTED_GLASS_PRESET` and `VaultView`/`isFxStale` tests.
6. **Zero-Quantity Position Remaining After Full Sell**:
   - Selling 100% of shares sets `quantity = 0` while keeping the instrument in `holdings` (valid per `validatePortfolioDocument` line 194: `quantity >= 0`). `evaluatePortfolio` handles `quantity === 0` gracefully (`currentValueTwd = 0`, `unrealizedPlPct = 0`). Ensure drawer UI still allows deleting or re-buying a `0`-share position.

---

## 5. Validation Architecture

### Test Environment
- **Runner**: Vitest `^5.0.5` (`npm.cmd test` → `vitest run`)
- **Typecheck & Build**: `npm.cmd run build` (`tsc && vite build`)
- **DOM Testing Pattern**: No `jsdom` or `@testing-library/react` is installed; existing UI tests in `tests/editorial-views.test.ts` use `react-dom/server` (`renderToStaticMarkup`) + pure TypeScript unit tests. Follow this zero-dependency pattern.

### Required Automated Test Coverage
1. **Pure Domain Unit Tests (`tests/desk.test.ts`)**:
   - `isDateStale`: fresh today (`false`), exactly 3 days (`false`), >3 days (`true`), missing/invalid date (`true`).
   - `sortDeskRows`: `BUY`/`SELL` with `shares > 0` always precede `HOLD`; within each group, sorted by descending `Math.abs(differenceTwd)`; missing-quote rows handled safely.
   - `filterDeskRows`: `TW` filter includes both `TW` and `TWO`; `actionableOnly` hides `HOLD` rows.
   - `computeDeskKpis`: verifies total assets, total unrealized P&L %, actionable count, total abs drift, actual vs target cash %, stale quote count, and stale FX flag.
   - `applyTradeExecution`:
     - Buy adds shares and computes weighted average cost `(oldQty * oldCost + buyQty * buyPrice) / (oldQty + buyQty)`.
     - Buy from 0 shares sets `averageCost = buyPrice`.
     - Buy with `syncCash: true` deducts `buyQty * buyPrice` from `doc.cash[currency]`; rejects when cash is insufficient.
     - Sell subtracts shares and preserves `averageCost` unchanged.
     - Sell rejects `shares > holding.quantity` (oversell guard).
     - Sell with `syncCash: true` adds `sellQty * sellPrice` to `doc.cash[currency]`.
   - `applyBatchManualQuotes`: updates multiple `manualPriceOverride` entries atomically with valid `asOf`, rejects invalid prices/dates without partial mutation.
2. **SSR & Component Contract Tests (`tests/editorial-views.test.ts`)**:
   - `FLUTED_GLASS_PRESET` 11-parameter lock (unchanged).
   - `TopNav` renders `DESK`, `LEDGER`, `VAULT`, persistent `LOCAL` / `DEMO` indicator, and `STOCK: COTTON` / `STOCK: SUMI`.
   - `DeskView` renders 4-cell KPI strip, 4-column table headers, zero `thumb-flute-veil`, stale badge when quote >3 days old, `DEMO` read-only banner with `LOCAL` switch CTA, and empty-state CTA when `holdings.length === 0`.
   - `PositionDrawer` renders `averageCost`, `longTermTargetPrice`, target price gap %, Buy/Sell trade logger, and disabled controls in `DEMO` mode.
   - `BatchQuotePanel` renders all holdings with price inputs and `asOf` date input.
   - `RebalanceView` (`LEDGER`) preserves descending `|differenceTwd|` order, `BUY`/`SELL` separation, and Taipei daily snapshots.
   - `VaultView` preserves `MANUAL FX` labels and `isFxStale` >3-day warnings.
3. **Existing Suite Regression**:
   - `tests/portfolio.test.ts`, `tests/history.test.ts`, `tests/allocation-preview.test.ts` must continue passing without modification.

### Manual & Responsive Verification Checklist
- Run `npm.cmd test` and `npm.cmd run build` (must exit 0).
- Verify in `npm.cmd run dev` at **360px**, **390px**, and **1440px** viewports:
  - `HeroCover` WebGL loads and enters `DESK` cleanly via 670ms `OpticalCurtain`.
  - `TopNav` has zero horizontal overflow at `360px`.
  - `DESK` 4-column table (desktop) and compact single-column rows (360px/390px) have zero horizontal scrollbar.
  - Slide-over drawer opens/closes smoothly (including `Escape` key), records a Buy/Sell trade with cash sync, and updates KPIs + table immediately.
  - Batch quote update updates multiple holdings and clears stale badges.
  - Cotton/Sumi and Taiwan/International P&L toggles persist across page reload and keep `BUY` (blue) / `SELL` (amber) strictly distinct.
