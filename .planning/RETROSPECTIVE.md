# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1.1 — Polish & Usability

**Shipped:** 2026-12-10 (override closeout with known gaps)
**Phases:** 7 planned, 3 executed (1, 5, 6) | **Plans:** 9 executed | **Sessions:** multiple

### What Was Built
- Manual FX rate management (Phase 1): USD/TWD + JPY/TWD entry, persistence, JSON round-trip, stale warnings (FX-01..03)
- Swing-Trader UX (Phase 5): DESK/LEDGER/VAULT decision-first workflow, PositionDrawer trade logger, batch quotes, persisted TW/INTL P&L mode
- Optional local quote platform (Phase 6): stdlib-only `scripts/quote_server.py`, typed frontend client + `useQuoteSync` 10-minute auto-refresh, online UI simplification with symbol auto-resolve

### What Worked
- Porting proven logic from the investment platform server.py kept Phase 6 contract risk low; offline mocked tests matched the Python suite 1:1
- Optional-prop online branches preserved every offline/DEMO SSR assertion while adding the live UI
- Browser-driven UAT caught a real resolve race (stale completion overwriting mid-flight edits) that unit tests could not see

### What Was Inefficient
- Phases 2–4 were skipped without roadmap resequencing, leaving checkbox/traceability debt an audit had to surface later
- Phase 1 verification digitized early then went stale as covered files kept changing; no regenerate-on-touch habit
- Large pre-existing uncommitted WIP in App.tsx/styles.css made atomic per-task commits sweep unrelated same-file work

### Patterns Established
- Attempt-time throttling: stamp `lastSyncAttemptMs` before fetch so 429/offline consume the full interval
- Wholesale latest-attempt errors replacement in snapshot merges (never append)
- Optional local backend with silent health probe: static hosting degrades to OFFLINE branch from first paint, no flicker
- `quoteKey` re-verification inside functional state updaters before destructive one-click recoveries

### Key Lessons
1. Regenerate a phase verification (or refresh its fingerprint) in the same session that changes covered source files, or it silently goes stale.
2. When a phase is skipped, resequence ROADMAP/traceability immediately — stale checkboxes corrupt every later audit and progress route.
3. Interaction-timing truths (in-flight guards, stale completions) need browser-level UAT; SSR/unit tests structurally cannot prove them.
4. Keep executor commits file-scoped but commit or stash WIP first on multi-session worktrees to avoid sweeping unrelated same-file changes.

### Cost Observations
- Model mix: inherit profile (orchestrator model throughout; no typed subagent dispatch available in this harness — executor/verifier roles ran inline)
- Sessions: Phase 6 executed + verified across one long session plus follow-up quick tasks
- Notable: inline sequential execution traded parallelism for reliability on a linear 1→2→3 dependency chain

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v1.1 | multiple | 7 planned / 3 executed | First GSD milestone close via override; audit-first gap surfacing |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|-------------------|
| v1.1 | 60 Vitest + 16 Python unittest | n/a | 0 (stdlib-only quote server; yfinance optional/lazy) |

### Top Lessons (Verified Across Milestones)

1. Interaction-timing behavior requires live-browser UAT evidence, not only unit/SSR tests (v1.1).
