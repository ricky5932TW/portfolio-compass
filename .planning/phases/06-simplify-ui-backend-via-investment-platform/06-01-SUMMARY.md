---
phase: 06-simplify-ui-backend-via-investment-platform
plan: 01
subsystem: api
tags: [python, http-server, yahoo-finance, fx, cors]

requires:
  - phase: investment-platform server.py (external reference)
    provides: Yahoo v8 chart fetch/parse, portfolio quote/FX/resolve logic
provides:
  - Stateless local HTTP quote service (scripts/quote_server.py) on port 4173
  - GET /api/health, POST /api/portfolio/quotes, GET /api/portfolio/resolve with CORS
  - USD/TWD + JPY/TWD FX with USD/TWD ÷ JPY=X cross-rate fallback
  - Optional lazy yfinance fallback (never on HTTP 429)
  - quote-server npm script
affects: [06-02 quoteApi client, 06-03 UI simplification]

actuals:
  tokens: 34000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - Stdlib-only ThreadingHTTPServer with allowlisted Yahoo hosts
    - Per-symbol error isolation (single-symbol miss never 500s the request)

key-files:
  created:
    - scripts/quote_server.py
    - tests/test_quote_server.py
  modified:
    - package.json

key-decisions:
  - "CACHE_TTL locked at 60.0s: 60s only guards short-window repeats, not upstream protection over the frontend 600s cadence — must not be raised to chase the 10-minute refresh."
  - "Quote fan-out pool locked at literal ThreadPoolExecutor(max_workers=8)."
  - "Snapshot response returns only freshly fetched quotes/FX (no ledger merge) to keep the service strictly stateless."

patterns-established:
  - "Optional local backend: frontend degrades to cache + manual entry when health probe fails"

requirements-completed: [D-01, D-02, D-03]

coverage:
  - id: D1
    description: "Stateless quote server serves health/quotes/resolve with CORS, FX cross-rate, 1mo fallback, 400/404/413/429 classification"
    requirement: "D-01"
    verification:
      - kind: unit
        ref: "tests/test_quote_server.py"
        status: pass
      - kind: other
        ref: "npm.cmd run quote-server + GET http://127.0.0.1:4173/api/health (Windows PowerShell smoke, HTTP 200)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Server performs zero ledger disk I/O"
    requirement: "D-02"
    verification:
      - kind: unit
        ref: "tests/test_quote_server.py#test_stateless_source_has_no_ledger_reference + test_quotes_post_creates_no_files"
        status: pass
    human_judgment: false

duration: ~35min
completed: 2026-12-10
status: complete
---

# Phase 6: 使用投資決策平台簡化介面與後端接口 Summary

**Stdlib-only stateless quote server ported from the investment platform — health/quotes/resolve endpoints, FX cross-rate fallback, and offline HTTP contract tests (16 passing)**

## Performance

- **Tasks:** 2
- **Files modified:** 3 (2 created, 1 modified)
- **Completed:** 2026-12-10

## Accomplishments
- Ported Yahoo Finance v8 fetch/parse/build_quote, portfolio candidate resolution, `5d`→`1mo` fallback, and `resolve_portfolio_instrument` into `scripts/quote_server.py` (zero pip dependencies; optional lazy `yfinance` only on non-429 v8 failures).
- `POST /api/portfolio/quotes` fans out via literal `ThreadPoolExecutor(max_workers=8)`, preserves per-symbol error isolation (both-ranges-empty → HTTP 200 + per-symbol `errors`), computes `USD/TWD` and `JPY/TWD` with `USD/TWD ÷ JPY=X` cross-rate fallback (6-decimal rounding), and enforces 128 KB body → HTTP 413 / malformed or non-list instruments → HTTP 400.
- Added `"quote-server": "python scripts/quote_server.py"` to `package.json`. Windows PowerShell smoke: actually ran `npm.cmd run quote-server` (python launcher, Python 3.12.10 on PATH), observed HTTP 200 from `GET http://127.0.0.1:4173/api/health` (`ttl: 60.0`, `service: portfolio-compass-quotes`), then terminated the process.
- Offline suite `tests/test_quote_server.py`: 16 tests passing (`python -m unittest -v`), existing 40 Vitest tests unaffected.

## Task Commits

1. **Task 1: Port Stateless Local Quote Server and Add quote-server Script** - `edd6cd7` (feat)
2. **Task 2: Add Offline Unit & HTTP Contract Tests** - `393a754` (test)

## Files Created/Modified
- `scripts/quote_server.py` - Stateless quote/FX/resolve HTTP service (`QuoteRequestHandler`, `DualStackServer`, `CACHE_TTL = 60.0`)
- `tests/test_quote_server.py` - Offline unittest/HTTP contract suite (health/CORS incl. `Access-Control-Max-Age: 600`, cross-rate exact rounding, 1mo fallback, both-empty HTTP 200, 429/no-yfinance, yfinance fallback, 400/413, resolve AUTO TW/JP/US + explicit-US 404, statelessness)
- `package.json` - `quote-server` npm script

## Decisions Made
- Locked `CACHE_TTL = 60.0`: 60s only guards short-window repeats, not upstream protection over the frontend 600s cadence (429 protection rests on the 06-02 attempt throttle and no-yfinance-on-429 here).
- `fetch_portfolio_market_snapshot(instruments)` accepts a parsed list (handler enforces 413/400 guards) and also tolerates a raw bytes body; response carries fresh quotes only — no ledger merge, zero `portfolio_ledger.json` references.
- `UpstreamError` accepts both source `UpstreamError(status, message)` and `UpstreamError(message, status)` orders.

## Deviations from Plan
None - plan executed exactly as written. (The source platform server.py has no portfolio `_fetch_yfinance_spot`, so the lazy fallback was implemented new per plan D-01 specification and invoked only after non-429 v8/1mo failures.)

## Issues Encountered
None. `yfinance` is not installed in this environment (`yfinanceAvailable: false`); the fallback correctly no-ops via `ImportError` guard and is exercised in tests via mocks.

## Self-Check: PASSED
- `python -m py_compile scripts/quote_server.py` exit 0; ephemeral health probe `HEALTH_OK` with CORS `*`.
- `python -m unittest -v tests/test_quote_server.py` — 16 tests OK, 0 skipped.
- `npm.cmd test` — 40 tests passed.
- Windows smoke via `npm.cmd run quote-server` — HTTP 200 on 4173.

## Next Phase Readiness
- 06-02 can wire the typed frontend client against the frozen HTTP contract (`/api/health` includes `service` + `ttl: 60.0` + `yfinanceAvailable`).
