# 持倉羅盤 (Portfolio Compass)

## What This Is

Portfolio Compass (持倉羅盤) is a free, open-source, local-first static web application built with React 18, TypeScript, and Vite 6. It lets individual investors consolidate multi-market holdings (`TW`, `TWO`, `US`, `JP`) and multi-currency cash reserves (`TWD`, `USD`, `JPY`), compare current vs. target allocation in TWD, track daily portfolio history, and compute whole-share rebalancing trades entirely in the browser. Since v1.1 it ships a decision-first DESK/LEDGER/VAULT workflow with a slide-over PositionDrawer, and an optional stdlib-only local quote service (`scripts/quote_server.py`) that auto-refreshes live quotes/FX in LOCAL mode while static GitHub Pages deployments degrade to cache + manual entry.

## Core Value

Give disciplined investors clear, emotion-free, local-first portfolio allocation visibility and actionable whole-share rebalancing guidance without ever uploading financial data to a server.

## Requirements

### Validated

- ✓ Multi-market holdings CRUD for `TW`, `TWO`, `US`, and `JP` with average cost, quantity, target weight, optional long-term target price, and manual price override (`src/lib/portfolio.ts`, `src/App.tsx`) — existing
- ✓ Multi-currency cash reserve tracking (`TWD`, `USD`, `JPY`) with target cash weight percentage and TWD conversion using snapshot FX rates (`src/lib/portfolio.ts`, `src/App.tsx`) — existing
- ✓ Current vs. target allocation comparison charts, unallocated weight tracking, configurable rebalance alert thresholds, and per-market minimum share lot thresholds (`src/components/AllocationPreview.tsx`, `src/lib/portfolio.ts`) — existing
- ✓ Whole-share buy/sell recommendation engine (`recommendWholeShareTrade`) with semantic color decoupling (blue buy / amber sell vs. Taiwan red-up / green-down P&L) (`src/lib/portfolio.ts`, `src/App.tsx`) — existing
- ✓ Local-only `localStorage` persistence with isolated Demo mode, Taipei-date daily snapshots (`DailySnapshot`), and pure-SVG history trend charts (`src/lib/history.ts`, `src/components/HistoryTrends.tsx`) — existing
- ✓ JSON backup export and validated import (5 MB cap, schema validation, overwrite confirmation) plus local data clear (`src/App.tsx`, `src/lib/portfolio.ts`) — existing
- ✓ Automated Vitest unit tests (`tests/portfolio.test.ts`, `tests/history.test.ts`, `tests/allocation-preview.test.ts`) and GitHub Pages CI/CD deployment (`.github/workflows/pages.yml`) — existing
- ✓ Interactive promotional video, narration, original ducked soundtrack, and local-only privacy policy page (`public/promo/`, `scripts/promo_*.py`, `privacy.html`) — existing
- ✓ Manual FX rate editor (`USD`/`JPY` to `TWD` with as-of date, `localStorage` persistence, JSON round-trip, source labels + >3-day stale warnings) (`src/components/VaultView.tsx`, `src/App.tsx`) — v1.1 (FX-01..03)
- ✓ Swing-trader decision-first workflow: DESK 4-column table + KPI strip, LEDGER rebalance/snapshots, VAULT cash/FX/backup, PositionDrawer trade logger + batch quotes, persisted TW/INTL P&L color mode — v1.1 (Phase 5)
- ✓ Optional local quote service (`scripts/quote_server.py`, port 4173) with Yahoo v8 quotes, USD/TWD + JPY/TWD cross-rate FX, symbol resolve, CORS, and frontend 10-minute auto-refresh with DEMO isolation — v1.1 (Phase 6)

### Active

- [ ] Empty-state onboarding experience with compass visual and one-click preset portfolio templates (60/40, All-Market, 90/10) — carried from v1.1 (ONBD-01/02 unsatisfied at close)
- [ ] Unified Neo-Fintech design token system resolving the visual gap between the dark hero header and light body cards — carried from v1.1 (UI-01 unsatisfied; Cotton/Sumi shipped instead)
- [ ] Updated OpenGraph social card assets and responsive visual verification across 360px, 390px, and 1440px viewports — carried from v1.1 (BRAND-01 partial, BRAND-02 unsatisfied)

### Out of Scope

- Cloud accounts, login, or remote database sync — violates local-first zero-trust privacy architecture
- Automated brokerage account linking or live trade execution — introduces credential security risks and broker lock-in
- Paid subscriptions, advertisements, or third-party analytics/tracking SDKs — product is free, open-source, and zero-tracking
- Backend-dependent live quote/FX APIs requiring secret keys or remote hosting — deployment is pure static GitHub Pages (superseded in part by the optional localhost-only quote service shipped in v1.1 Phase 6; static hosting remains keyless)

## Context

- **Brownfield State**: v1.1 shipped 2026-12-10 (override closeout with known gaps, see `.planning/v1.1-MILESTONE-AUDIT.md`); v1.0.0 remains live on GitHub Pages (`https://ricky5932tw.github.io/portfolio-compass/`). Test gates: 60 Vitest + 16 Python quote-server tests, production build green.
- **Known Product Gap**: New local users still have no preset-template onboarding for foreign holdings (ONBD-02 deferred); manual FX entry itself shipped in v1.1 Phase 1.
- **Known Verification Debt**: Phase 1 verification digest is stale (regenerate via `$gsd-execute-phase 01`); ONBD/UI/BRAND requirements remain unverified (see milestone audit).
- **Strategic Direction**: `COMMERCIAL_STRATEGY.md` defines the Neo-Fintech Precision visual direction, target personas, semantic color decoupling rules, and backlog items (`TASK-FE-01`, `TASK-FE-02`, `TASK-ART-01`, `TASK-ART-02`).
- **Tech Stack**: React 18.3, TypeScript 5.7, Vite 6.1, Vitest 5.0, zero runtime CSS frameworks (custom `src/styles.css`), Python scripts for promo media pipeline.

## Constraints

- **Privacy & Architecture**: 100% client-side `localStorage`; never introduce backend storage, remote telemetry, or third-party tracking cookies.
- **Domain Invariants**: Maintain `differenceTwd = currentValueTwd - targetAmountTwd` (positive = overallocated/sell, negative = underallocated/buy) and strict visual separation between P&L and rebalance actions.
- **Verification**: All changes must pass `npm.cmd test` (Vitest) and `npm.cmd run build` (`tsc && vite build`); on Windows PowerShell, invoke via `npm.cmd` or `cmd.exe /c npm`.
- **Deployment**: Must remain compatible with static GitHub Pages subpath hosting (`.github/workflows/pages.yml`, Node.js 22).

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Local-first static architecture (`localStorage` + JSON backup) | Guarantees sovereign financial privacy and free GitHub Pages hosting | ✓ Good |
| Decouple rebalance colors (blue buy / amber sell) from P&L colors | Eliminates cognitive conflict with Taiwan red-up / green-down convention | ✓ Good |
| Manual quotes & FX without live API dependencies | Keeps deployment keyless, static, and immune to API breakage | ✓ Good (manual FX shipped v1.1 Phase 1) |
| Optional localhost quote service, stateless, stdlib-only (v1.1 Phase 6) | Live quotes/FX/refresh without compromising static GitHub Pages or localStorage ownership | ✓ Good |
| Attempt-time throttle + wholesale latest-attempt errors (v1.1 Phase 6) | 429/offline failures consume the full interval; error state always describes the latest attempt | ✓ Good |
| Override closeout of v1.1 with known gaps | Ship Phase 5/6 value now; carry ONBD/UI/BRAND gaps as deferred tech debt | ⚠️ Revisit (regenerate Phase 1 verification; schedule or descope Phases 2–4) |
| Initialize GSD with YOLO mode, Standard granularity, Inherit model profile | Autonomous brownfield initialization on Antigravity runtime without interrupting user | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-10 after v1.1 milestone*
