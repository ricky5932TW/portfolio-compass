---
phase: 07-readme
plan: 02
subsystem: docs
tags: [readme, screenshots, cotton-sumi, demo-mode, cdp, quote-server]

# Dependency graph
requires:
  - phase: 07-readme
    provides: Redesigned 1200x630 Cotton social-card.svg and favicon.svg emitted to dist/
provides:
  - Recaptured 1440x900 desktop screenshot of Cotton DESK view in Demo mode (artifacts/ui-desktop.png)
  - Recaptured 390x844 mobile screenshot of Cotton DESK view in Demo mode (artifacts/ui-mobile.png)
  - Rewritten README.md with Cotton social-card banner, fresh screenshots, current 3-view workflow, and two-mode quote/FX documentation
affects: [github-pages-deploy, repo-front-page]

# Actuals (#2632)
actuals:
  tokens: 1009
  tasks: 2
  commits: 2
commits: 2
plan_head_before: feb877c598536a325ea0ce5b6e6e7933fc73740e
plan_head_after: a64df7f5b50dfffa133771d3968d582e21a8d3b0

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Headless Edge CDP screenshot capture on a fresh temporary profile in Demo mode"
    - "Two-mode README architecture (GitHub Pages pure-static offline mode vs. optional local Python quote service)"

key-files:
  created: []
  modified:
    - artifacts/ui-desktop.png
    - artifacts/ui-mobile.png
    - README.md

key-decisions:
  - "Captured both desktop (1440x900) and mobile (390x844) PNGs using installed Microsoft Edge headless over DevTools Protocol (CDP) on Vite preview port 4174 with zero extra npm/pip dependencies"
  - "Removed legacy Deep-Sea-Blue promo links and production instructions from README.md while preserving all promo files on disk unchanged"

patterns-established:
  - "Fresh-profile Demo-mode capture verification: assert MODE // DEMO (READ-ONLY) banner and seed symbols (2330, 0050, AAPL, 7203) before saving PNGs"

requirements-completed: [D-05, D-06, D-07, D-08]

coverage:
  - id: D1
    description: "Recaptured 1440x900 desktop and 390x844 mobile screenshots of the Cotton DESK view in Demo mode with MODE // DEMO (READ-ONLY) banner and seed holdings visible"
    requirement: "D-05"
    verification:
      - kind: automated_ui
        ref: "Edge headless CDP capture on http://127.0.0.1:4174/ + Python PNG IHDR/SHA-256 verify (ui-desktop.png 1440x900 62962B 067aa7de6a2f; ui-mobile.png 390x844 43403B 15e1120f52df)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Rewrote README.md to embed ./social-card.svg banner, ./artifacts/ui-desktop.png, and ./artifacts/ui-mobile.png, and removed legacy Deep-Sea-Blue promo links/tutorial without touching promo files on disk"
    requirement: "D-06"
    verification:
      - kind: other
        ref: "PowerShell README_OK check (all required strings present, zero banned legacy strings, all ./ links resolve) + promo git status baseline unchanged (M scripts/promo_music.py)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Documented current DESK/LEDGER/VAULT architecture, PositionDrawer trade logger, TW/INTL P&L toggle decoupled from blue/amber actions, and both offline static and local quote-server modes"
    requirement: "D-07"
    verification:
      - kind: other
        ref: "PowerShell README_OK check + npm.cmd run build (BUILD_OK) + npm.cmd test (6 files, 60 tests passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Documented optional local quote service (start-local.bat, npm.cmd run quote-server, 10-min refresh, /api/portfolio/resolve) and static GitHub Pages offline fallback with 3-day stale warnings"
    requirement: "D-08"
    verification:
      - kind: other
        ref: "PowerShell README_OK check + npm.cmd run build + npm.cmd test"
        status: pass
    human_judgment: false

# Metrics
duration: 4min
completed: 2026-12-10
status: complete
---

# Phase 7 Plan 02: Screenshot Recapture & README Rewrite Summary

**Recaptured 1440×900 desktop and 390×844 mobile Demo-mode DESK screenshots via headless Edge CDP and rewrote `README.md` with the Cotton `social-card.svg` banner, current 3-view workflow, and two-mode quote documentation**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-10T07:35:26Z
- **Completed:** 2026-12-10T07:39:00Z
- **Tasks:** 2
- **Files modified:** 3 (`artifacts/ui-desktop.png`, `artifacts/ui-mobile.png`, `README.md`)

## Accomplishments
- Built the current app (`npm.cmd run build`) and served it on preview port `4174` (`http://127.0.0.1:4174/`). Used `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` headless over CDP against a fresh temporary browser profile to toggle `#btn-mode` (`LOCAL` -> `DEMO`), navigate to `[data-route="desk"]`, wait for the 670ms `OpticalCurtain` transition, verify `MODE // DEMO (READ-ONLY)` banner visibility, and capture `artifacts/ui-desktop.png` (1440×900, 62,962 bytes, SHA-256 `067aa7de6a2f...`) and `artifacts/ui-mobile.png` (390×844, 43,403 bytes, SHA-256 `15e1120f52df...`).
- Visually inspected both captured PNGs to verify Cotton light-paper rendering, visible `MODE // DEMO (READ-ONLY)` banner, DESK decision table with seed holdings (`2330`, `AAPL`, `7203`, `0050`), and absence of any real LOCAL holdings.
- Rewrote `README.md` to open with `./social-card.svg` and embed both `./artifacts/ui-desktop.png` and `./artifacts/ui-mobile.png`, document the Cotton & Sumi visual system, `DESK` / `LEDGER` / `VAULT` views, `PositionDrawer` trade logger, `TW` (`紅漲綠跌`) vs `INTL` (`綠漲紅跌`) P&L toggle decoupled from blue/amber rebalance actions, and both usage modes (GitHub Pages static offline mode vs. optional local Python quote service via `start-local.bat` / `npm.cmd run quote-server` with 10-minute auto-refresh and `/api/portfolio/resolve`).
- Removed all legacy Deep-Sea-Blue promo links, promo script instructions, and stale no-auto-quote / no-FX-input claims from `README.md`, while preserving all promo files untouched (`git status --porcelain` on `public/promo/index.html`, `scripts/promo_render.py`, `scripts/promo_narration.py`, `scripts/promo_music.py`, `artifacts/promo.mp4`, `artifacts/promo-narration.wav` remained identical to the pre-task baseline ` M scripts/promo_music.py`).

## Task Commits

Each task was committed atomically:

1. **Task 1: Recapture Desktop and Mobile Screenshots in Demo Mode (DESK View)** - `03fd080` (docs)
2. **Task 2: Rewrite README — New Banner and Screenshots, Legacy Promo Removed, Current Features and Two Quote Modes Documented** - `a64df7f` (docs)

## Files Created/Modified
- `artifacts/ui-desktop.png` - Fresh 1440×900 capture of Cotton DESK view in Demo mode (`067aa7de6a2f...`).
- `artifacts/ui-mobile.png` - Fresh 390×844 capture of Cotton DESK view in Demo mode (`15e1120f52df...`).
- `README.md` - Complete rewrite aligned with Cotton & Sumi brand visuals, current 3-view swing-trader features, and two-mode quote/FX workflow.

## Decisions Made
- Drove the pre-installed Microsoft Edge binary (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`) via a throwaway Node 24 WebSocket CDP script in `$env:TEMP` against Vite preview port `4174` so zero screenshot dependencies were added to `package.json`.
- Cleaned up both the temporary Edge user-data directory and the preview server background process immediately after verification.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Phase 7 (`07-readme`) plans 07-01 and 07-02 are complete; `social-card.svg`, `favicon.svg`, `artifacts/ui-desktop.png`, `artifacts/ui-mobile.png`, and `README.md` are unified under the Cotton & Sumi brand aesthetic and ready for verification / milestone wrap-up.

## Self-Check: PASSED

- Verified `artifacts/ui-desktop.png` (1440×900, 62962 bytes, SHA-256 `067aa7de6a2f...`) and `artifacts/ui-mobile.png` (390×844, 43403 bytes, SHA-256 `15e1120f52df...`) exist and passed both Python dimension/hash verification and visual inspection (`MODE // DEMO (READ-ONLY)` banner visible on both).
- Verified `README.md` passed all PowerShell required/banned literal checks (`README_OK`), relative `./` link checks, promo baseline preservation (` M scripts/promo_music.py`), `npm.cmd run build` (`BUILD_OK`), and `npm.cmd test` (6 files, 60 tests passed).
- Verified commits `03fd080` and `a64df7f` exist as ancestors of `HEAD` with zero unintended file deletions.

---
*Phase: 07-readme*
*Completed: 2026-12-10*
