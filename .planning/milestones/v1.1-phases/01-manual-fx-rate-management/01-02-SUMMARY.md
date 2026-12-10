---
phase: 01-manual-fx-rate-management
plan: 02
type: feature
wave: 2
status: complete
completed_at: 2026-12-09T21:16:55+08:00
files_modified:
  - src/styles.css
  - src/components/AllocationSvg.tsx
  - src/components/HoldingsView.tsx
  - src/components/HoldingDetailView.tsx
  - src/components/RebalanceView.tsx
  - src/components/VaultView.tsx
  - src/components/Toast.tsx
  - src/App.tsx
---

# Plan 01-02 Summary: Editorial Inner Views (HOLDINGS, DETAIL, REBALANCE, VAULT) & Micro-Optical Interactions

## What Was Built

- **Monograph Inner Styles (`src/styles.css`)**: Added architectural 1px-bordered styles for `.works-grid`, `.thumb-flute-veil`, `.case-banner-wrap`, `.spec-grid`, `.note-list`/`.note-row`, `.vault-stack`/`.vault-panel`, `.vault-input`, `.stale-badge`, `.source-badge`, `.action-buy`/`.action-sell`, and mobile `<= 820px` responsive rules.
- **HOLDINGS Index (`src/components/AllocationSvg.tsx`, `src/components/HoldingsView.tsx`)**: Implemented procedural 16:10 (`viewBox="0 0 640 400"`) Swiss geometric allocation SVGs per market (`TW`, `TWO`, `US`, `JP`, `CASH`) beneath hover-clearing `.thumb-flute-veil` cards, with sticky left portfolio valuation and `ALL / TW / US / JP / CASH` filters.
- **DETAIL View (`src/components/HoldingDetailView.tsx`)**: Built the 280px scroll-driven fluted glass header reducing veil opacity linearly across `0..240px` (`AIR GAP 14.0 mm` → `INTIMATE CONTACT // AIR GAP 0.0 mm`), 3-column `spec-grid` with whole-share rebalance action strictly separated from P&L, pull-quote, and inline edit/delete maintenance without `window.alert`/`window.confirm`.
- **REBALANCE & LEDGER (`src/components/RebalanceView.tsx`)**: Built the `.note-list` accordion sorting holdings by descending `|differenceTwd|` (`differenceTwd = currentValueTwd - targetAmountTwd`; negative = `BUY`, positive = `SELL`, zero trade = `HOLD`) and displaying expandable Taipei-date daily snapshot history.
- **VAULT, Manual FX & Toast (`src/components/VaultView.tsx`, `src/components/Toast.tsx`, `src/App.tsx`)**: Centralized manual `USD/TWD` & `JPY/TWD` FX rate inputs (persisted under `portfolio-compass:manual-fx` with explicit `MANUAL FX` source label, >3-day stale detection via `isFxStale`, and JSON export/import round-trip), add-holding form, multi-currency cash reserves, Local/Demo toggle, and bottom-centered `Toast` replacing all `alert()` calls.

## Verification

- `npm.cmd test`: 3 test files, 27 tests passed (exit 0).
- `npm.cmd run build`: `tsc && vite build` succeeded cleanly (41 modules transformed, exit 0).
