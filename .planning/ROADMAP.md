# Roadmap: 持倉羅盤 (Portfolio Compass)

## Overview

Milestone v1.1 closes the highest-impact local-first usability gaps on top of the live v1.0.0 Portfolio Compass release: adding manual FX rate entry so foreign-asset users can complete TWD valuations without external backups, upgrading empty-state onboarding with one-click portfolio presets, unifying the Neo-Fintech visual token system with configurable P&L color conventions, and updating OpenGraph social assets with full responsive verification.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3, 4): Planned milestone work
- Decimal phases (e.g., 2.1): Urgent insertions (marked with INSERTED)

- [x] **Phase 1: Manual FX Rate Management** — Local UI, persistence, JSON backup round-trip, and stale-rate warnings for USD/TWD and JPY/TWD (completed 2026-12-09)
- [ ] **Phase 2: Empty-State Onboarding & Preset Templates** — Compass empty-state visual and 3 one-click starter portfolio templates
- [ ] **Phase 3: Unified Neo-Fintech Theme & P&L Color Mode** — Unified CSS design tokens, `tabular-nums` alignment, and persisted TW/International P&L toggle
- [ ] **Phase 4: Brand Social Assets & Responsive Verification** — 1200x630 OpenGraph SVG asset wired in `index.html` and multi-viewport + test/build verification
- [x] **Phase 5: Swing-Trader UX and Decision-First Workflow** — Decision-first `DESK`, `LEDGER`, `VAULT`, slide-over `PositionDrawer`, Buy/Sell trade logger, batch quotes, and persisted TW/INTL P&L toggle (completed 2026-12-10)
- [x] **Phase 6: 使用投資決策平台簡化介面與後端接口** — 提醒使用投資決策平台去簡化介面與後端接口 (completed 2026-12-10)
- [ ] **Phase 7: 更新readme、縮圖以統合主視覺**

## Phase Details

### Phase 1: Manual FX Rate Management
**Goal:** Enable local-mode users to enter, persist, export/import, and monitor manual `USD/TWD` and `JPY/TWD` exchange rates so foreign holdings and cash achieve full TWD valuation without importing a pre-populated backup.
**Mode:** mvp
**UI hint:** yes
**Depends on:** Nothing (first phase)
**Requirements:** FX-01, FX-02, FX-03
**Success Criteria** (what must be TRUE):
  1. User in local mode can enter and save manual `USD/TWD` and `JPY/TWD` rates with an as-of date directly in the UI.
  2. Saved manual FX rates persist in `localStorage`, round-trip cleanly through JSON export and validated import, and immediately unlock TWD valuation and Taipei-date daily snapshots for foreign holdings and cash.
  3. FX rate displays show explicit source labels and flag rates older than 3 days as stale, matching manual quote override behavior.
  4. Existing and newly added Vitest unit tests pass via `npm.cmd test`.
**Plans:** TBD

### Phase 2: Empty-State Onboarding & Preset Templates
**Goal:** Replace the bare zero-holdings view in local mode with a compass empty-state onboarding experience and three one-click starter portfolio templates.
**Mode:** mvp
**UI hint:** yes
**Depends on:** Phase 1
**Requirements:** ONBD-01, ONBD-02
**Success Criteria** (what must be TRUE):
  1. User with zero holdings in local mode sees a compass empty-state visual with concise local-first guidance rather than an empty list.
  2. User can click any of 3 preset templates (Classic 60/40, All-Market TW+US+Bond+Cash, Buffett 90/10) to populate local holdings, target weights, and usable baseline quotes/FX.
  3. Applying a preset does not leak into or alter isolated Demo mode state.
**Plans:** TBD

### Phase 3: Unified Neo-Fintech Theme & P&L Color Mode
**Goal:** Unify the application under Neo-Fintech CSS design tokens with `tabular-nums` numeric alignment and a persisted Taiwan/International P&L color toggle strictly decoupled from rebalance action colors.
**Mode:** mvp
**UI hint:** yes
**Depends on:** Phase 2
**Requirements:** UI-01, UI-02
**Success Criteria** (what must be TRUE):
  1. Hero header, summary cards, holdings cards, allocation charts, and history panels share a cohesive Neo-Fintech token palette in `src/styles.css` with no jarring dark/light surface seam.
  2. Monetary values, weights, share counts, and percentages render with `tabular-nums` alignment across desktop and mobile views.
  3. User can toggle P&L display between Taiwan mode (red-up / green-down) and International mode (green-up / red-down), persisted in `localStorage`, while rebalance actions remain strictly blue (buy) and amber (sell).
**Plans:** TBD

### Phase 4: Brand Social Assets & Responsive Verification
**Goal:** Deliver the updated 1200x630 Neo-Fintech OpenGraph social card wired into `index.html` and verify all primary user flows across 360px, 390px, and 1440px viewports alongside automated tests and production build.
**Mode:** mvp
**UI hint:** yes
**Depends on:** Phase 3
**Requirements:** BRAND-01, BRAND-02
**Success Criteria** (what must be TRUE):
  1. `social-card.svg` (1200x630) reflects the unified Neo-Fintech brand identity and is properly referenced by OpenGraph/Twitter meta tags in `index.html`.
  2. Empty state, Demo mode, manual FX/holding forms, and JSON export/import render without overflow or layout breakage at 360px, 390px, and 1440px widths.
  3. `npm.cmd test` and `npm.cmd run build` exit cleanly with zero TypeScript or test errors.
**Plans:** TBD

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Manual FX Rate Management | 3/3 | Complete    | 2026-12-09 |
| 2. Empty-State Onboarding & Preset Templates | 0/0 | Not started | - |
| 3. Unified Neo-Fintech Theme & P&L Color Mode | 0/0 | Not started | - |
| 4. Brand Social Assets & Responsive Verification | 0/0 | Not started | - |
| 5. Swing-Trader UX and Decision-First Workflow | 3/3 | Complete | 2026-12-10 |
| 6. 使用投資決策平台簡化介面與後端接口 | 3/3 | Complete    | 2026-12-10 |
| 7. 更新readme、縮圖以統合主視覺 | 0/0 | Not started | - |

### Phase 5: Swing-Trader UX and Decision-First Workflow

**Goal:** Transform Portfolio Compass inner pages into a calm, decision-first swing-trader workflow (DESK 4-column decision table + 4-cell KPI strip, LEDGER rebalance & Taipei snapshots, VAULT cash/FX/backup, right slide-over PositionDrawer with Buy/Sell trade logger, batch quote updates, and persisted TW/INTL P&L color mode) while preserving the WebGL HeroCover, 670ms OpticalCurtain, Cotton/Sumi paper-stock aesthetic, and 100% local-first Instrument schema compatibility.
**Requirements**: D-01 through D-16 (05-CONTEXT.md)
**Depends on:** Phase 4
**Plans:** 3 plans

Plans:
- [x] [05-01-PLAN.md](.planning/phases/05-swing-trader-ux-and-decision-first-workflow/05-01-PLAN.md) — Wave 1: Pure swing-trader domain engine (`src/lib/desk.ts`), P&L color tokens & decision table CSS, 3-route `TopNav`, `DeskView`, and `App.tsx` tracer slice
- [x] [05-02-PLAN.md](.planning/phases/05-swing-trader-ux-and-decision-first-workflow/05-02-PLAN.md) — Wave 2: Right slide-over `PositionDrawer` (quick quote, Buy/Sell trade logger, full edit), `BatchQuotePanel`, `LEDGER` / `VAULT` wiring, and cleanup of obsolete gallery views
- [x] [05-03-PLAN.md](.planning/phases/05-swing-trader-ux-and-decision-first-workflow/05-03-PLAN.md) — Wave 3: Pure domain unit tests (`tests/desk.test.ts`), updated SSR contract tests (`tests/editorial-views.test.ts`), and full build/regression gate

### Phase 6: 使用投資決策平台簡化介面與後端接口

**Goal:** 提醒使用投資決策平台去簡化介面與後端接口
**Depends on:** Phase 5
**Requirements:** D-01 through D-10 (06-CONTEXT.md)
**Plans:** 3/3 plans complete

Plans:
- [x] 06-01-PLAN.md
- [x] 06-02-PLAN.md
- [x] 06-03-PLAN.md
- [ ] [06-01-PLAN.md](.planning/phases/06-simplify-ui-backend-via-investment-platform/06-01-PLAN.md) — Wave 1: Port stateless local Python quote/FX/resolve server (`scripts/quote_server.py`), add `quote-server` script, and offline `unittest` suite (`tests/test_quote_server.py`)
- [ ] [06-02-PLAN.md](.planning/phases/06-simplify-ui-backend-via-investment-platform/06-02-PLAN.md) — Wave 2: Typed quote API client (`src/lib/quoteApi.ts`), `useQuoteSync` 10-min auto-refresh + Visibility API hook (`src/lib/useQuoteSync.ts`), `App.tsx` wiring, and `tests/quote-api.test.ts`
- [ ] [06-03-PLAN.md](.planning/phases/06-simplify-ui-backend-via-investment-platform/06-03-PLAN.md) — Wave 3: Online UI simplification for `DeskView`, `VaultView`, and `PositionDrawer` with Cotton/Sumi override disclosures, symbol auto-resolution, extended SSR tests, and full regression gate

### Phase 7: 更新readme、縮圖以統合主視覺

**Goal:** [To be planned]
**Requirements**: TBD
**Depends on:** Phase 6
**Plans:** 0 plans

Plans:
- [ ] TBD (run /gsd-plan-phase 7 to break down)
