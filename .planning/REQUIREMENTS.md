# Requirements: 持倉羅盤 (Portfolio Compass)

**Defined:** 2026-12-09
**Core Value:** Give disciplined investors clear, emotion-free, local-first portfolio allocation visibility and actionable whole-share rebalancing guidance without ever uploading financial data to a server.

## v1 Requirements

Requirements for the current brownfield milestone (v1.1 polish & usability). Each maps to a roadmap phase.

### Manual FX Rate Management

- [ ] **FX-01**: User can enter and update manual `USD/TWD` and `JPY/TWD` exchange rates with an as-of date directly in the local-data UI
- [ ] **FX-02**: User's manual FX rates persist in `localStorage`, round-trip through JSON export/import backups, and immediately unlock full TWD valuation and daily snapshots for foreign holdings and cash
- [ ] **FX-03**: User sees explicit source labels and stale-data warnings (>3 days) for FX rates, consistent with manual quote overrides

### Onboarding & Empty State

- [ ] **ONBD-01**: User with zero holdings in local mode sees a compass empty-state visual with clear local-first guidance instead of a bare blank view
- [ ] **ONBD-02**: User can apply any of 3 one-click preset portfolio templates (Classic 60/40, All-Market TW+US+Bond+Cash, Buffett 90/10) from the empty state into local data

### Visual System & Semantic Theme

- [ ] **UI-01**: User experiences a unified Neo-Fintech design token system (`src/styles.css`) eliminating the visual gap between the dark hero header and body cards, with `tabular-nums` numeric alignment
- [ ] **UI-02**: User can toggle P&L color convention between Taiwan mode (red-up / green-down) and International mode (green-up / red-down), persisted in `localStorage`, while rebalance actions remain strictly decoupled (blue buy / amber sell)

### Brand Assets & Responsive Verification

- [ ] **BRAND-01**: Repository includes updated 1200x630 OpenGraph social card SVG asset matching the Neo-Fintech identity and wired in `index.html`
- [ ] **BRAND-02**: Empty state, Demo mode, FX/holding forms, and JSON import/export pass responsive checks at 360px, 390px, and 1440px widths alongside `npm.cmd test` and `npm.cmd run build`

## v2 Requirements

Deferred to future milestones.

### Analytics & Portability

- **HIST-01**: User can annotate cash inflows/outflows on daily snapshots to distinguish contributions from market gains
- **EXPT-01**: User can export current holdings and whole-share rebalance orders as CSV
- **LOT-01**: User can override minimum trading share lot size per individual holding

## Out of Scope

| Feature | Reason |
|---------|--------|
| Cloud accounts, login, or remote sync | Violates local-first zero-trust privacy architecture |
| Automated brokerage linking or trade execution | Introduces credential security risk and broker lock-in |
| Backend-dependent live quote/FX APIs | Deployment is keyless static GitHub Pages |
| Paid tiers, ads, or third-party analytics SDKs | Product is free, open-source, and zero-tracking |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FX-01 | Phase 1 | Pending |
| FX-02 | Phase 1 | Pending |
| FX-03 | Phase 1 | Pending |
| ONBD-01 | Phase 2 | Pending |
| ONBD-02 | Phase 2 | Pending |
| UI-01 | Phase 3 | Pending |
| UI-02 | Phase 3 | Pending |
| BRAND-01 | Phase 4 | Pending |
| BRAND-02 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 9 total
- Mapped to phases: 9
- Unmapped: 0

---
*Requirements defined: 2026-12-09*
*Last updated: 2026-12-09 after initialization*
