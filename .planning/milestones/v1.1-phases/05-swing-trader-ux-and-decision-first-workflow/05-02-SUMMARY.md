---
phase: 05-swing-trader-ux-and-decision-first-workflow
plan: 02
subsystem: drawer-batch-quotes-and-wiring
tags: [position-drawer, batch-quotes, trade-logger, ledger, vault]
requires:
  - 05-01
provides:
  - Right slide-over PositionDrawer with Quick Quote, Buy/Sell Trade Logger, Swing-Trader Target Metrics, and Full Edit/Delete
  - Atomic BatchQuotePanel modal for multi-holding manualPriceOverride updates
  - Complete App.tsx wiring without OpticalCurtain interruption on row clicks
  - Clean removal of obsolete HoldingsView.tsx and HoldingDetailView.tsx
affects:
  - src/components/PositionDrawer.tsx
  - src/components/BatchQuotePanel.tsx
  - src/components/RebalanceView.tsx
  - src/components/VaultView.tsx
  - src/App.tsx
tech-stack:
  added: []
  patterns:
    - Slide-over PositionDrawer mounted above DESK/LEDGER without page-level OpticalCurtain transition
    - Atomic multi-holding quote updates with dirty-row tracking
key-files:
  created:
    - src/components/PositionDrawer.tsx
    - src/components/BatchQuotePanel.tsx
  modified:
    - src/components/RebalanceView.tsx
    - src/components/VaultView.tsx
    - src/App.tsx
decisions:
  - Bound PositionDrawer target-price inputs and gap calculations strictly to instrument.longTermTargetPrice.
  - Replaced window.alert/window.confirm with inline role="alert" messages, two-step inline delete confirmation, and Toast notifications.
metrics:
  completed_date: "2026-12-10"
---

# Phase 05 Plan 02: Slide-Over Position Drawer, Batch Quote Panel & Wiring Summary

Completed Wave 2 interactive swing-trader workflow:

- **`src/components/PositionDrawer.tsx`**: Implemented the right-side slide-over drawer (`Escape` + backdrop close, zero curtain transition) featuring Decision Spec Grid, Swing-Trader Target Metrics (`averageCost`, `longTermTargetPrice`, `targetPriceGapPct`, `targetPriceGapFromCostPct`), single-holding Quick Quote form, Buy/Sell Trade Logger (live weighted average cost preview, oversell guard, optional currency cash sync), collapsible Full Edit + two-step inline delete confirmation, and Demo read-only lock with `SWITCH TO LOCAL`.
- **`src/components/BatchQuotePanel.tsx`**: Implemented the modal batch quote editor with shared `AS OF DATE`, stale indicator badges, dirty-row tracking, atomic validation via `applyBatchManualQuotes`, and Demo read-only lock.
- **`src/components/RebalanceView.tsx`**: Updated to `LEDGER // 02` with `.pnl-pos`/`.pnl-neg` on total unrealized P&L and direct `PositionDrawer` opening from `INSPECT / EDIT POSITION`.
- **`src/App.tsx`**: Wired `handleQuickQuote`, `handleExecuteTrade`, `handleApplyBatchQuotes`, `PositionDrawer`, and `BatchQuotePanel`, and removed all references to the deleted `HoldingsView.tsx` and `HoldingDetailView.tsx`.
- **Verification**: `npm.cmd run build` (`tsc && vite build`) exited 0 cleanly.
