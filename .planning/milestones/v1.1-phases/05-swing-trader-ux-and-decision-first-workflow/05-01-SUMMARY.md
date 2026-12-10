---
phase: 05-swing-trader-ux-and-decision-first-workflow
plan: 01
subsystem: domain-and-navigation
tags: [swing-trader, desk, topnav, pnl-tokens, css]
requires: []
provides:
  - Pure swing-trader domain helpers in src/lib/desk.ts
  - Decoupled P&L color tokens, KPI strip, 4-col decision table, and 360px TopNav CSS
  - Consolidated 3-route TopNav (DESK / LEDGER / VAULT) with LOCAL/DEMO and P&L: TW/INTL toggles
  - Decision-first DeskView with 4-cell KPI strip and market/actionable filters
affects:
  - src/lib/desk.ts
  - src/styles.css
  - src/components/TopNav.tsx
  - src/components/DeskView.tsx
  - src/components/VaultView.tsx
tech-stack:
  added: []
  patterns:
    - Pure domain module (src/lib/desk.ts) zero DOM dependencies
    - CSS custom-property P&L mode decoupling (--pnl-up/--pnl-down vs --action-buy/--action-sell)
key-files:
  created:
    - src/lib/desk.ts
    - src/components/DeskView.tsx
  modified:
    - src/styles.css
    - src/components/TopNav.tsx
    - src/components/VaultView.tsx
decisions:
  - Kept Instrument schema in src/lib/portfolio.ts unchanged; reused longTermTargetPrice and manualPriceOverride.
  - Delegated VaultView.isFxStale to shared isDateStale in src/lib/desk.ts and anchored #vault-fx.
metrics:
  completed_date: "2026-12-10"
---

# Phase 05 Plan 01: Tracer Slice — Pure Domain Engine, P&L Tokens, TopNav & DeskView Summary

Completed the Wave 1 domain and UI foundation for the swing-trader decision-first workflow:

- **`src/lib/desk.ts`**: Implemented pure domain helpers `isDateStale` (Taipei `+08:00` 3-day threshold), `buildDeskRows`, `sortDeskRows` (`BUY`/`SELL` before `HOLD`, descending `|differenceTwd|`), `filterDeskRows` (`TW` includes `TW`+`TWO`), `computeDeskKpis` (single-counted cash, total unrealized P&L %, actionable count, abs drift, quote/FX staleness), `applyTradeExecution` (buy weighted average cost, sell cost preservation & oversell guard, optional currency cash sync with `1e-9` epsilon clamping), and `applyBatchManualQuotes` (atomic validation & `manualPriceOverride` update).
- **`src/styles.css`**: Restored the full ATELIER KŌ × Cotton/Sumi paper-stock system and added decoupled `--pnl-up` / `--pnl-down` tokens (`body[data-pnl-mode="intl"]`), `.demo-banner`, `.kpi-strip`, `.desk-toolbar`, `.desk-table`, `.desk-row` (4-col desktop, 2-line single-col <= 820px), `.position-drawer`, `.batch-modal-panel`, and 360px-safe `.top-nav` responsive rules.
- **`src/components/TopNav.tsx`**: Consolidated inner routes to `DESK`, `LEDGER`, `VAULT` (`AppRoute = 'cover' | 'desk' | 'ledger' | 'vault'`) alongside persistent `LOCAL / DEMO`, `P&L: TW / INTL`, and `STOCK: COTTON / SUMI` controls.
- **`src/components/DeskView.tsx`**: Built the 4-cell KPI strip (with clickable stale jump to Batch Quotes or `#vault-fx`), market/actionable filters, 4-column typographic decision table (zero `.thumb-flute-veil`), Demo read-only banner, and empty-state CTA.
- **`src/components/VaultView.tsx`**: Delegated `isFxStale` to `isDateStale`, added `#vault-fx` anchor, and added optional `LONG-TERM TARGET PRICE` in Add Holding.
