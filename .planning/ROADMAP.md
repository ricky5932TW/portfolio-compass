# Roadmap: 持倉羅盤 (Portfolio Compass)

## Overview

Milestone v1.1 closes the highest-impact local-first usability gaps on top of the live v1.0.0 Portfolio Compass release: adding manual FX rate entry so foreign-asset users can complete TWD valuations without external backups, upgrading empty-state onboarding with one-click portfolio presets, unifying the Neo-Fintech visual token system with configurable P&L color conventions, and updating OpenGraph social assets with full responsive verification.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3, 4): Planned milestone work
- Decimal phases (e.g., 2.1): Urgent insertions (marked with INSERTED)

- [ ] **Phase 1: Manual FX Rate Management** — Local UI, persistence, JSON backup round-trip, and stale-rate warnings for USD/TWD and JPY/TWD
- [ ] **Phase 2: Empty-State Onboarding & Preset Templates** — Compass empty-state visual and 3 one-click starter portfolio templates
- [ ] **Phase 3: Unified Neo-Fintech Theme & P&L Color Mode** — Unified CSS design tokens, `tabular-nums` alignment, and persisted TW/International P&L toggle
- [ ] **Phase 4: Brand Social Assets & Responsive Verification** — 1200x630 OpenGraph SVG asset wired in `index.html` and multi-viewport + test/build verification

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
| 1. Manual FX Rate Management | 0/0 | Not started | - |
| 2. Empty-State Onboarding & Preset Templates | 0/0 | Not started | - |
| 3. Unified Neo-Fintech Theme & P&L Color Mode | 0/0 | Not started | - |
| 4. Brand Social Assets & Responsive Verification | 0/0 | Not started | - |

## Backlog

### Phase 999.1: 使用投資決策平台簡化介面與後端接口 (BACKLOG)

**Goal:** 提醒使用投資決策平台去簡化介面與後端接口
**Requirements:** TBD
**Plans:** 0 plans

Plans:
- [ ] TBD (promote with /gsd-review-backlog when ready)
