# Milestones

## v1.1 Polish & Usability (Shipped: 2026-12-10)

**Phases completed:** 4 phases, 9 plans, 7 tasks

**Key accomplishments:**
- Manual FX rate management shipped (Phase 1): local UI entry/persistence/JSON round-trip and >3-day stale warnings for USD/TWD + JPY/TWD (FX-01..03)
- Swing-Trader UX shipped (Phase 5): DESK decision table + KPI strip, LEDGER snapshots, VAULT cash/FX/backup, PositionDrawer trade logger, persisted TW/INTL P&L mode
- Stdlib-only stateless quote server ported from the investment platform — health/quotes/resolve endpoints, FX cross-rate fallback, and offline HTTP contract tests (16 passing)
- Frontend quote sync live: typed client + `useQuoteSync` (silent probe, 10-min visibility-gated refresh, attempt-throttled) with DEMO-isolated `initialQuote` upsert — 57 Vitest tests and `tsc && vite build` green
- Online UI simplification shipped: DeskView live controls, VaultView read-only FX + symbol auto-resolve, PositionDrawer collapsed override — full regression gate green (16 Python + 60 Vitest + build)

### Known Gaps

Override closeout accepted by user on 2026-12-10. See `.planning/milestones/v1.1-MILESTONE-AUDIT.md` (status: gaps_found, 3/9 requirements satisfied).

- **ONBD-01** (Phase 2): compass empty-state onboarding — unsatisfied, never planned
- **ONBD-02** (Phase 2): 3 one-click preset templates — unsatisfied, never planned
- **UI-01** (Phase 3): unified Neo-Fintech token system — unsatisfied (Cotton/Sumi shipped instead)
- **UI-02** (Phase 3): P&L color toggle — partial (delivered under Phase 5, never formally verified)
- **BRAND-01** (Phase 4): OpenGraph social card — partial (1200x630 asset + og tags exist, legacy colors, unverified)
- **BRAND-02** (Phase 4): responsive verification 360/390/1440px — unsatisfied, never executed
- Phase 7 (README): empty pending phase, goal unplanned

Known verification overrides: 3 phases not phase-complete at close (Phase 1 stale digest; Phases 2–4 unstarted; Phase 7 pending) — accepted as deferred tech debt. Audit-open scan at close: all artifact types clear, 0 newly acknowledged, 0 carried forward.

---
