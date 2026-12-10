---
phase: 06-simplify-ui-backend-via-investment-platform
researched: 2026-12-10
status: complete
confidence: high
---

# Phase 6 Research: 使用投資決策平台簡化介面與後端接口

## Summary

Phase 6 ports the stateless market quote, FX rate (`USD/TWD`, `JPY/TWD` with `USD/TWD ÷ JPY=X` cross-rate fallback), and symbol resolution logic from `~\OneDrive\文件\投資決策平台\server.py` into a lightweight local Python server (`scripts/quote_server.py`) inside Portfolio Compass, and connects the React frontend (`src/App.tsx`, `DeskView`, `VaultView`, `PositionDrawer`) to auto-refresh quotes and FX rates on load, every 10 minutes, and via one-click manual refresh.

The porting source already uses the exact same market (`TW` / `TWO` / `US` / `JP`) and currency (`TWD` / `USD` / `JPY`) conventions as `src/lib/portfolio.ts`. The primary path in `server.py` relies solely on Python 3 standard library calls to Yahoo Finance v8 chart endpoints (`query1` / `query2.finance.yahoo.com/v8/finance/chart/...`) with a 60-second in-memory TTL cache and a `5d` → `1mo` holiday fallback. In the current Windows environment, Python 3.12.10 is installed while `yfinance` is not installed, so the stdlib Yahoo v8 path MUST be the primary path with `yfinance` kept strictly as an optional `try: import yfinance` fallback.

Two critical architectural details must be handled cleanly during planning:
1. **Precedence of existing manual overrides (`manualPriceOverride` and `manualFx`):** `evaluatePortfolio()` currently prefers `instrument.manualPriceOverride ?? snapshot.quotes.find(...)`, and `App.tsx` prefers `manualFx ? { ...realSnapshot, fx: manualFx } : realSnapshot`. If live quotes/FX are written only to `realSnapshot`, any pre-existing manual overrides will shadow live updates unless the sync flow explicitly handles clearing or prioritizing overrides.
2. **Strict `localStorage` ownership & static GitHub Pages compatibility:** Unlike `投資決策平台/server.py`, the ported `scripts/quote_server.py` MUST NOT read or write `portfolio_ledger.json`. All portfolio state, quote cache, and history stay in browser `localStorage`; when the local server is offline (or when opened on GitHub Pages), the UI silently degrades to cached quotes/FX and restores full manual input forms.

---

## Architectural Responsibility Map

| Tier | Owner / Files | Responsibilities | Explicit Non-Responsibilities |
|------|---------------|------------------|-------------------------------|
| **Local Quote Backend (Optional)** | `scripts/quote_server.py` | Stateless HTTP server (`GET /api/health`, `POST /api/portfolio/quotes`, `GET /api/portfolio/resolve`, `OPTIONS` CORS); Yahoo Finance v8 chart fetch (`1d`/`5d` + `1mo` fallback); optional `yfinance` fallback; `USD/TWD` & `JPY/TWD` (with `USD/TWD ÷ JPY=X` cross-rate); 60s in-memory TTL cache; `ThreadPoolExecutor` fan-out. | No disk ledger (`portfolio_ledger.json`), no auth, no frontend static serving required, no AI/macro/news/Fib endpoints. |
| **Frontend API & Sync Layer** | `src/lib/quoteApi.ts` (+ optional `src/lib/useQuoteSync.ts`) | Typed `fetch` wrappers with `AbortController` timeouts; safe JSON parsing; `mergeLiveMarketSnapshot()` merging partial quotes & partial FX without violating `isValidFxRates`; 10-min interval + Page Visibility API throttling. | No direct DOM manipulation; no mutation of `DEMO` state; no `localStorage` schema breaking changes. |
| **Application State & Persistence** | `src/App.tsx` | Health probe on mount; `quoteServiceStatus` (`checking` / `online` / `offline`); manual one-click refresh; strict `LOCAL` vs. `DEMO` isolation; `localStorage` persistence (`STORAGE_SNAPSHOT_REAL`, `STORAGE_MANUAL_FX`, `STORAGE_PORTFOLIO_REAL`); toast notifications for refresh/429/offline. | No Yahoo URL construction or HTTP parsing inline in components. |
| **Decision & Vault UI** | `DeskView.tsx`, `VaultView.tsx`, `PositionDrawer.tsx`, `BatchQuotePanel.tsx` | Conditional UI simplification when online in `LOCAL` mode: collapse manual batch/FX/quick-quote editors behind `手動覆寫` disclosures; show live status + 10m auto indicator + one-click refresh; wire `/api/portfolio/resolve` in `VaultView` Add Holding form. | No direct `fetch` calls inside presentation components (pass callbacks/state from `App.tsx` or `quoteApi` handler); preserve offline & `DEMO` behavior. |
| **Core Valuation Domain** | `src/lib/portfolio.ts`, `src/lib/desk.ts` | Unchanged `Instrument` schema, `differenceTwd = currentValueTwd - targetAmountTwd`, whole-share rebalance math, stale (>3d) detection. | Do not add network/side-effect logic to pure domain engines. |

---

## Locked Decisions (from `06-CONTEXT.md`)

- **D-01:** Port streamlined Python quote service from `投資決策平台/server.py`: `TW`/`TWO`/`US`/`JP` live quotes, `USD/TWD` & `JPY/TWD` FX (with `USD/TWD ÷ JPY=X` fallback), symbol resolution; stdlib Yahoo v8 primary + optional `yfinance` fallback.
- **D-02:** Optional local backend only — `localStorage` + JSON backup remain 100% source of truth; no external `portfolio_ledger.json`; seamless offline / GitHub Pages static fallback.
- **D-03:** Keep contract endpoints `GET /api/health`, `POST /api/portfolio/quotes`, `GET /api/portfolio/resolve` with CORS headers.
- **D-04:** Auto-detect local service on mount; if online in `LOCAL` mode, refresh immediately and every **10 minutes** (`600_000 ms`).
- **D-05:** One-click manual refresh button; persist successful results to local cache; fall back to last cache + manual input when offline.
- **D-06:** `DEMO` mode strictly read-only and isolated from auto-refresh and manual overrides.
- **D-07:** `DESK` removes persistent `BatchQuotePanel` primary button when online, showing connection status, 10-min auto-refresh status, and one-click refresh; manual batch panel available offline or via explicit override toggle.
- **D-08:** `VAULT` FX panel defaults read-only when online (live rates, `asOf`, source) with manual inputs collapsed under `手動覆寫`; expanded when offline.
- **D-09:** `VAULT` Add Holding enables `/api/portfolio/resolve` auto-fill (market, name, live price) when online; falls back to manual flow when offline.
- **D-10:** `PositionDrawer` collapses single-holding manual `QUICK QUOTE` under a `手動覆寫` disclosure when online; expanded when offline.

**Deferred (Out of Scope):** Bidirectional `portfolio_ledger.json` sync, QuantGlass AI forecast streaming, macro dashboard, watchlist news, Fibonacci target endpoints.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Python | `scripts/quote_server.py` | ✓ | 3.12.10 | — |
| Node.js | Vite build / Vitest | ✓ | v24.19.0 | — |
| npm (`npm.cmd`) | Scripts & verification | ✓ | 11.17.0 | — |
| `yfinance` (Python pkg) | Optional quote fallback (D-01) | ✗ | — | Stdlib Yahoo Finance v8 API (`urllib.request`) is primary; `yfinance` imported lazily inside `try/except ImportError` |

**Missing dependencies with no fallback:** None.

**Missing dependencies with fallback:**
- `yfinance` is not installed in the system Python environment. The backend MUST run cleanly with zero pip packages installed, treating `yfinance` strictly as an optional secondary fallback when installed.

---

## Backend Porting Specification (`scripts/quote_server.py`)

### Source Mapping from `~\OneDrive\文件\投資決策平台\server.py`

| Function / Component | Source Lines in `server.py` | Porting Action |
|----------------------|-----------------------------|----------------|
| `YAHOO_HOSTS`, `USER_AGENT`, `SYMBOL_MAP`, `SYMBOL_RE`, `CACHE_TTL=60.0` | L115–170 | Port subset needed for `USD/TWD` (`TWD=X`), `JPYTWD=X`, `JPY=X`, and market symbols. |
| `_normalize_raw_symbol`, `to_yahoo`, `resolve_yahoo` | L172–235 | Port intact; handles `TYO:/TSE:/JP:/TW:/TWO:` prefixes and `.TW`/`.TWO`/`.T` suffixes. |
| `UpstreamError`, `_http_text`, `_http_json`, `_cached`, `fetch_yahoo_chart` | L242–314 | Port intact; preserves dual-host failover (`query1` → `query2`) and HTTP 404/429 classification. |
| `_round`, `parse_bars`, `build_quote` | L317–415 | Port intact; filters null/zero bars and derives spot/time cleanly. |
| `_portfolio_candidate_yahoos`, `_extract_yahoo_spot_and_date`, `_quote_as_of_taipei`, `_fetch_portfolio_instrument_quote` | L1500–1593 | Port intact + add optional `yfinance` fallback if stdlib Yahoo v8 fails with non-429 error. |
| `_resolve_portfolio_candidates`, `resolve_portfolio_instrument` | L1595–1707 | Port intact; AUTO mode probes `.TW` → `.TWO` for numeric codes and `US` for alpha symbols, respecting explicit `.T`/`JP:` suffixes. |
| `fetch_portfolio_market_snapshot` | L1709–1868 | Port intact **MINUS** `_read_portfolio_locked()` / `_write_portfolio_locked()` disk I/O (per D-02, return fresh `quotes`, `fx`, `errors`, `fetchedAt`, `rateLimited` directly; browser owns cache). |
| CORS headers (`do_OPTIONS`, `_json`) | L2970–3030 | Port `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, POST, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, Accept`, `Access-Control-Max-Age: 600`. |
| `DualStackServer`, `main()` | L3348–3383 | Port `DualStackServer` (`::` + `127.0.0.1` fallback) with `--host` and `--port`. |

### Recommended Port & Startup Ergonomics

- **Default Port:** `4173` (matches `投資決策平台/server.py` L3361). This gives a major ergonomic win: if the user already has `投資決策平台/server.py` running on `http://localhost:4173`, Portfolio Compass connects to it immediately with zero extra setup; if not, running `npm.cmd run quote-server` starts `scripts/quote_server.py` on the same port `4173`. Support `--port` CLI flag and `QUOTE_SERVER_PORT` env var for overrides.
- **Frontend Endpoint Default:** `import.meta.env.VITE_QUOTE_API_BASE || 'http://127.0.0.1:4173'` (strip trailing slash). Using `127.0.0.1` avoids Windows IPv6 `localhost` resolution delays when IPv6 bind falls back to IPv4.
- **Package Scripts (`package.json`):** Add `"quote-server": "python scripts/quote_server.py"`.
- **Optional `yfinance` Fallback:** Implement `_fetch_yfinance_spot(ysym: str) -> tuple[float, str, str | None] | None` that lazily imports `yfinance` inside `try/except ImportError`, reads `fast_info` / `history(period='5d')`, and returns `(price, as_of_taipei, short_name)` only when the stdlib Yahoo v8 path fails (and never on HTTP 429).

### Exact API Contracts (D-03)

1. **`GET /api/health`**
   - Response `200`: `{"ok": true, "service": "portfolio-compass-quotes", "cacheEntries": 12, "ttl": 60.0, "yfinanceAvailable": false}`
2. **`POST /api/portfolio/quotes`**
   - Request body (max 128 KB): `{"instruments": [{"market": "TW", "symbol": "2330"}, {"market": "US", "symbol": "AAPL"}]}`
   - Response `200`:
     ```json
     {
       "ok": true,
       "quotes": [
         {"market": "TW", "symbol": "2330", "currency": "TWD", "price": 980.0, "asOf": "2026-12-10", "source": "K棒即時報價 (Yahoo)", "name": "TSMC", "yahooSymbol": "2330.TW"}
       ],
       "fx": {
         "base": "TWD",
         "rates": {"TWD": 1.0, "USD": 32.15, "JPY": 0.2145},
         "asOf": "2026-12-10",
         "source": "K棒即時匯率 (Yahoo)"
       },
       "errors": [],
       "fetchedAt": "2026-12-10T05:30:00+00:00",
       "rateLimited": false
     }
     ```
3. **`GET /api/portfolio/resolve?symbol=<raw>&market=<AUTO|TW|TWO|US|JP>`**
   - Response `200`:
     ```json
     {
       "ok": true,
       "market": "TW",
       "symbol": "2330",
       "yahooSymbol": "2330.TW",
       "name": "Taiwan Semiconductor Manufacturing",
       "currency": "TWD",
       "price": 980.0,
       "asOf": "2026-12-10",
       "source": "K棒即時報價 (Yahoo)"
     }
     ```
   - Error responses: `400` invalid symbol, `404` not found (with attempted candidates), `429` rate limited.

---

## Frontend Architecture & Integration Findings

### 1. Typed API Client (`src/lib/quoteApi.ts`)

Create a pure, testable module with injectable `fetchImpl` (or global `fetch` mocking in Vitest):
- `DEFAULT_QUOTE_API_BASE = 'http://127.0.0.1:4173'` (overridable via `import.meta.env.VITE_QUOTE_API_BASE`).
- `checkQuoteServiceHealth(baseUrl?, timeoutMs = 2000)` → returns `{ ok: boolean; yfinanceAvailable?: boolean }` (never throws; catches network/abort errors cleanly).
- `fetchPortfolioQuotes(instruments, baseUrl?, timeoutMs = 15000)` → `POST /api/portfolio/quotes`, validates response shape.
- `resolvePortfolioSymbol(symbol, market = 'AUTO', baseUrl?, timeoutMs = 8000)` → `GET /api/portfolio/resolve`.
- `mergeLiveMarketSnapshot(previous: MarketSnapshot, incoming: LiveQuotesResponse): MarketSnapshot`:
  - Merges `incoming.quotes` over `previous.quotes` keyed by `quoteKey(q.market, q.symbol)` so symbols that failed or hit 429 keep their last cached quote.
  - Merges `incoming.fx` defensively: if `incoming.fx` only contains `USD` or only `JPY`, merge with `previous.fx?.rates` so the resulting `FxRates` object still satisfies `isValidFxRates()` (`USD > 0 && JPY > 0`).
  - Stores `incoming.errors` into `snapshot.errors`.

### 2. Critical Pitfall: Manual Override Precedence (`manualPriceOverride` & `manualFx`)

Inspecting `src/lib/portfolio.ts:231` and `src/App.tsx:207-210` reveals:
- **Quotes:** `const quote = instrument.manualPriceOverride ?? snapshot.quotes.find(...)`
- **FX:** `const effectiveRealSnapshot = manualFx ? { ...realSnapshot, fx: manualFx } : realSnapshot`

**Impact:** If a user previously saved manual prices (stored on `instrument.manualPriceOverride`) or manual FX (`STORAGE_MANUAL_FX`), live quotes fetched into `realSnapshot` will be invisible because the manual override takes precedence.

**Recommended Plan Strategy:**
- **Do not change `Instrument` schema or `evaluatePortfolio()` precedence** — manual overrides should still win when explicitly set by the user.
- **Live FX vs. `manualFx`:**
  - On automatic background refresh: update `realSnapshot.fx` with live FX. If `manualFx` is null, live FX takes effect immediately. If `manualFx` is set, display a clear indicator (`手動覆寫中`) in `VaultView` with a one-click `恢復即時匯率` button that sets `manualFx(null)`.
  - On explicit manual「一鍵更新」click: optionally clear `manualFx` (or show a toast if manual overrides are active) — clearing `manualFx` on explicit refresh OR providing a dedicated `恢復即時匯率` button in `VaultView` keeps intent crystal clear. Prefer: keep explicit `manualFx` until user clicks `恢復即時匯率` (or clear `manualFx` only when user clicks `恢復即時匯率`), while ensuring new users (where `manualFx === null`) immediately get live FX.
- **Live Quotes vs. `manualPriceOverride`:**
  - When `VaultView` adds a holding via `/api/portfolio/resolve`, **do NOT populate `instrument.manualPriceOverride`** with the resolved live price. Instead, pass the resolved `Quote` to `App.tsx` (e.g., `onAddHolding(instrument, resolvedQuote?)`) so `App.tsx` inserts the quote into `realSnapshot.quotes`. That way, 10-minute auto-refreshes will automatically keep the new holding's price up to date!
  - In `PositionDrawer`, if `instrument.manualPriceOverride` is present while online, show a `手動覆寫中` tag and a `清除覆寫並恢復即時報價` button (reusing the existing `onUpdateHolding` / `delete updated.manualPriceOverride` path).
  - In `DeskView` / `BatchQuotePanel`, when online, users who previously used manual quotes before Phase 6 may still have `manualPriceOverride` on holdings; consider allowing `一鍵更新` to either leave explicit overrides intact with a note, or offer a quick way to clear overrides.

### 3. Auto-Refresh & Visibility API (`src/App.tsx`)

- **Constants:** `AUTO_REFRESH_INTERVAL_MS = 10 * 60 * 1000` (600,000 ms).
- **Mount flow:**
  1. Probe `GET /api/health` (2s timeout). Set `quoteServiceStatus` to `'online'` or `'offline'`.
  2. If `'online'` and `mode === 'real'`, immediately run `refreshLiveQuotes({ silent: true })` (even if `realDoc.holdings.length === 0`, still fetch FX so `VAULT` displays live `USD/TWD` & `JPY/TWD`).
- **10-minute timer + Visibility API:**
  - `window.setInterval` every 10 minutes when `quoteServiceStatus === 'online' && mode === 'real'`.
  - If `document.visibilityState === 'hidden'`, skip the tick.
  - Listen to `document.addEventListener('visibilitychange', ...)`: when returning to `'visible'` and `Date.now() - lastSyncAttemptMs >= AUTO_REFRESH_INTERVAL_MS`, trigger an immediate refresh.
- **Manual One-Click Refresh (`handleRefreshQuotes`):**
  - Guarded against `mode === 'demo'` (returns early / disabled).
  - Guarded against concurrent in-flight requests via `refreshingRef`.
  - Calls `fetchPortfolioQuotes` directly (which also serves as a reconnect attempt if the user started `quote_server.py` after opening the page). If it succeeds, flips `quoteServiceStatus` to `'online'` and updates `lastQuoteSyncAt`. If unreachable, flips to `'offline'` and toasts `本機報價服務離線 · 沿用快取與手動模式`.
  - On `rateLimited: true`, keeps cached quotes/FX and toasts `上游速率受限 (HTTP 429) · 已保留快取報價`.
- **Avoid redundant fetches on state churn:** Use a `ref` for `realDoc.holdings` inside the 10-min interval callback so editing cash/weights/trades doesn't reset the 10-minute timer or spam Yahoo.

### 4. Component-by-Component UI Changes (D-07 to D-10)

All new props on `DeskView`, `VaultView`, and `PositionDrawer` MUST be optional with offline-compatible defaults so existing tests in `tests/editorial-views.test.ts` remain green without breaking.

- **`DeskView.tsx` (D-07):**
  - New optional props: `quoteServiceOnline?: boolean`, `isRefreshingQuotes?: boolean`, `lastQuoteSyncAt?: string | null`, `quoteRateLimited?: boolean`, `onRefreshQuotes?: () => void`.
  - In `.desk-toolbar`:
    - When `quoteServiceOnline && mode === 'real'`: show live status badge (`LIVE · 10M AUTO` + `HH:MM` or `429 RATE LIMITED`), primary/accent `一鍵更新` (`REFRESH`) button (disabled while `isRefreshingQuotes`), and a subdued secondary `手動覆寫` toggle/button that opens `BatchQuotePanel` on demand — removing the persistent `BATCH QUOTES` primary CTA.
    - When offline (or `mode === 'demo'`): keep existing `BATCH QUOTES` button + subtle `OFFLINE · LOCAL CACHE` indicator (in `real` mode) and a retry/reconnect button if helpful.
  - Update `handleFreshnessClick`: if `quoteServiceOnline && mode === 'real' && onRefreshQuotes`, clicking stale `DATA FRESHNESS` triggers `onRefreshQuotes()` instead of opening manual batch/FX forms.
- **`VaultView.tsx` (D-08 & D-09):**
  - New optional props: `quoteServiceOnline?: boolean`, `isRefreshingQuotes?: boolean`, `lastQuoteSyncAt?: string | null`, `hasManualFxOverride?: boolean`, `onRefreshQuotes?: () => void`, `onClearManualFx?: () => void`, `onResolveSymbol?: (symbol: string, market?: Market | 'AUTO') => Promise<ResolvedInstrument | { error: string }>`, and update `onAddHolding?: (instrument: Instrument, initialQuote?: Quote) => string | null`.
  - **Panel 01 (FX):**
    - When `quoteServiceOnline && mode === 'real'`: show a clean read-only architectural spec grid (`USD / TWD`, `JPY / TWD`, `AS OF`, `SOURCE`) + `一鍵更新` button (and `恢復即時匯率` if `hasManualFxOverride`), with the manual FX `<form>` collapsed inside a toggleable `手動覆寫匯率` disclosure (default closed).
    - When offline (or `mode === 'demo'`): show the existing manual FX form directly as before.
  - **Panel 02 (Add Holding):**
    - When `quoteServiceOnline && mode === 'real'`: put `SYMBOL` first with an inline `自動解析` (`RESOLVE`) button (and optional onBlur auto-trigger when symbol changes). Resolving calls `onResolveSymbol(symbolInput, 'AUTO')` and auto-fills `marketInput`, `nameInput`, and displays a read-only resolved live price badge (`即時現價：980 TWD · 2330.TW`). Hide/collapse `MANUAL PRICE (OPTIONAL)` behind an optional override field since live price is auto-populated into `realSnapshot.quotes` on submit.
    - When offline: retain the exact existing manual market selector + symbol + name + manual price form.
- **`PositionDrawer.tsx` (D-10):**
  - New optional props: `quoteServiceOnline?: boolean`, `onClearManualQuote?: (index: number) => void`.
  - When `quoteServiceOnline && mode === 'real'`: wrap the `QUICK QUOTE / 快速報價` form inside a collapsed toggle (`手動覆寫報價 / MANUAL OVERRIDE`, default closed, resets to closed when `holdingIndex` or `isOpen` changes). If `instrument.manualPriceOverride` is active, show a small `手動覆寫中` badge and a `恢復即時報價` button.
  - When offline (or `mode === 'demo'`): render `QUICK QUOTE / 快速報價` expanded as before.

### 5. Styling (`src/styles.css`)

Reuse existing Cotton / Sumi CSS custom properties (`--paper`, `--ink`, `--line`, `--accent`, `--buy`, `--sell`, `--muted`) and 1px architectural borders:
- `.quote-status-pill` (with `.is-online`, `.is-offline`, `.is-warn` variants) using monospace `tabular-nums`.
- `.override-disclosure` / `.override-toggle-btn` matching `.secondary-btn` and `.vault-panel` 1px grid lines.
- `.fx-readonly-grid` reusing `.drawer-spec-grid` / `.spec-cell` geometry.
- `.resolve-row` / `.resolved-preview` for `VaultView` symbol auto-resolution.

---

## Common Pitfalls & Mitigations

1. **Mixed Content on GitHub Pages (`https://` → `http://127.0.0.1:4173`):** Modern Chromium/Firefox treat `127.0.0.1` as a potentially trustworthy origin, and when the local server isn't running the connection fails fast (`ECONNREFUSED`). Catch all `fetch` errors silently on boot without `console.error` spam or error toasts so static GitHub Pages visitors see a clean offline experience.
2. **Partial FX Failure Breaking `isValidFxRates`:** `server.py` returns `fx` even if only `USD` succeeded and `JPY` failed. `App.tsx`'s `isValidFxRates()` requires both `USD > 0` and `JPY > 0`. Always merge partial `fx.rates` with `previous.fx?.rates` in `mergeLiveMarketSnapshot()` and only replace `fx` if valid.
3. **`manualPriceOverride` Shadowing Live Quotes on Newly Resolved Holdings:** Never write auto-resolved live prices into `instrument.manualPriceOverride`. Write them into `realSnapshot.quotes` so the 10-minute auto-refresh keeps updating them.
4. **Existing Test Compatibility (`tests/editorial-views.test.ts`):** Existing SSR tests render `DeskView`, `VaultView`, and `PositionDrawer` with current prop signatures and assert `'BATCH QUOTES'`, `'MANUAL FX'`, `'QUICK QUOTE'`. Keeping `quoteServiceOnline` optional (default `false`) guarantees 100% backward compatibility with all 40 existing tests while enabling dedicated tests for `quoteServiceOnline: true`.
5. **Windows PowerShell Verification:** Always run `npm.cmd test`, `npm.cmd run build`, and `python -m unittest` (never bare `npm` if PowerShell execution policy blocks `npm.ps1`).

---

## Validation Architecture

### Existing Test Infrastructure
- **Frontend test runner:** Vitest `^5.0.5` (`npm.cmd test` → `vitest run`, runs in ~1–2s)
- **Typecheck & bundle:** `npm.cmd run build` (`tsc && vite build`)
- **Existing test suites:** `tests/portfolio.test.ts`, `tests/desk.test.ts`, `tests/history.test.ts`, `tests/allocation-preview.test.ts`, `tests/editorial-views.test.ts` (40 tests total)
- **Backend test runner:** Python 3.12 stdlib `unittest` (`python -m unittest discover -s tests -p "test_*.py"`)

### Requirement-to-Test Mapping

| Decision / Requirement | Test Type | Automated Verification Command | Notes |
|------------------------|-----------|--------------------------------|-------|
| D-01 / D-03: Quote server endpoints (`/api/health`, `/api/portfolio/quotes`, `/api/portfolio/resolve`), CORS, `1mo` fallback, `USD/TWD ÷ JPY=X` cross-rate, 429 handling, optional `yfinance` fallback | Python Unit + HTTP Integration (mocked upstream) | `python -m unittest tests/test_quote_server.py` | Zero network required; starts `ThreadingHTTPServer` on ephemeral port `0` or tests handlers directly. |
| D-02 / D-05: `quoteApi.ts` offline fallback, timeout handling, `mergeLiveMarketSnapshot` (partial quotes, partial FX, 429 cache preservation) | Vitest Unit | `npm.cmd test` (`tests/quote-api.test.ts`) | Mock `fetch` cleanly; verify `isValidFxRates` invariant. |
| D-04 / D-06: 10-min interval + Visibility API gating + `DEMO` mode isolation | Vitest Unit | `npm.cmd test` (`tests/quote-api.test.ts`) | Test pure scheduling/guard helpers (`shouldAutoRefresh`, `isDemoBlocked`). |
| D-07 / D-08 / D-09 / D-10: `DeskView`, `VaultView`, `PositionDrawer` online vs. offline rendering & override disclosures | Vitest SSR (`renderToStaticMarkup`) | `npm.cmd test` (`tests/editorial-views.test.ts`) | Verify online hides persistent manual forms behind override toggles; offline preserves full manual UX. |
| Static build & TypeScript strictness | Build check | `npm.cmd run build` | Confirms `tsc && vite build` passes cleanly for GitHub Pages. |

### Wave 0 Gaps
- `tests/test_quote_server.py` — does not exist yet (create alongside `scripts/quote_server.py`).
- `tests/quote-api.test.ts` — does not exist yet (create alongside `src/lib/quoteApi.ts`).

---

## Recommended Plan Breakdown

A clean 3-plan wave structure fits Phase 6 naturally:
- **Plan 06-01 (Local Quote Backend):** Port `scripts/quote_server.py` from `投資決策平台/server.py` (stateless, stdlib Yahoo v8 + optional `yfinance` fallback, CORS, `/api/health`, `/api/portfolio/quotes`, `/api/portfolio/resolve`), add `quote-server` npm script, and verify with `tests/test_quote_server.py`.
- **Plan 06-02 (Frontend Quote Client & Auto-Refresh Sync):** Build `src/lib/quoteApi.ts` (typed client + `mergeLiveMarketSnapshot` + Visibility/10-min sync helpers), wire mount health check, 10-minute auto-refresh, manual one-click refresh, and `DEMO` isolation in `src/App.tsx`, and verify with `tests/quote-api.test.ts`.
- **Plan 06-03 (UI Simplification for DESK / VAULT / PositionDrawer):** Update `DeskView.tsx` (D-07), `VaultView.tsx` (D-08, D-09), `PositionDrawer.tsx` (D-10), and `src/styles.css` with Cotton/Sumi override disclosures, live FX read-only view, and symbol auto-resolution; extend `tests/editorial-views.test.ts` and verify full `npm.cmd test` + `npm.cmd run build`.
