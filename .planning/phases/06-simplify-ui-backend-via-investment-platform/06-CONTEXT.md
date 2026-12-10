# Phase 6: 使用投資決策平台簡化介面與後端接口 - Context

**Gathered:** 2026-12-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Port the lightweight market quote, FX rate (`USD/TWD`, `JPY/TWD` with cross-rate fallback), and symbol resolution backend logic from `~\OneDrive\文件\投資決策平台\server.py` (Yahoo Finance v8 API using Python standard library, with optional `yfinance` fallback) into Portfolio Compass as an optional local quote service. Connect the React frontend to auto-refresh quotes and FX rates on load, every 10 minutes, and on manual one-click refresh when the local service is online, while caching results locally and falling back gracefully to cached values and manual input when offline or hosted statically on GitHub Pages. Simplify `DESK`, `VAULT`, and `PositionDrawer` when online by collapsing manual batch/FX/price entry forms behind override toggles and enabling symbol auto-resolution for new holdings. Strictly preserve local-first `localStorage` portfolio ledger ownership, `differenceTwd = currentValueTwd - targetAmountTwd`, and `Instrument` schema backward compatibility.

</domain>

<decisions>
## Implementation Decisions

### 1. 報價後端移植與架構（Local Quote Backend Porting & Architecture）
- **D-01:** 從 `~\OneDrive\文件\投資決策平台\server.py` 抽離精簡版 Python 報價服務並移植進本專案，涵蓋全市場即時報價（`TW` / `TWO` / `US` / `JP`）、`USD/TWD` 與 `JPY/TWD` 匯率（含 `USD/TWD ÷ JPY=X` 交叉匯率備援）以及標的代碼自動解析；主路徑維持純 Python 標準庫呼叫 Yahoo Finance v8 API（免額外相依套件即可運行），並保留可選的 `yfinance` 備援機制。
- **D-02:** 本機報價服務採**選填串接（Optional Local Backend）**——持倉帳本、歷史快照與設定仍 100% 維持於瀏覽器 `localStorage` 與 JSON 備份，不強制寫入外部平台的 `portfolio_ledger.json`；當服務離線或透過 GitHub Pages 純靜態版開啟時，自動退回本地最後快取並保留手動輸入，確保純靜態部署完全相容。
- **D-03:** 後端接口沿用投資決策平台既有的契約結構（`GET /api/health`、`POST /api/portfolio/quotes`、`GET /api/portfolio/resolve`），並開放 CORS 標頭讓本機前端直接存取。

### 2. 報價自動更新與快取行為（Auto-Refresh & Caching Behavior）
- **D-04:** 進站時自動偵測本機報價服務是否在線；若在線，自動刷新一次全部持倉報價與 `USD/TWD`、`JPY/TWD` 匯率，並啟動 **每 10 分鐘自動更新一次** 的定時刷新。
- **D-05:** 同步提供手動「一鍵更新」按鈕供隨時立即抓取最新報價與匯率；所有成功抓取的結果皆寫入本地快取，離線時沿用最後一筆快取並開放手動輸入退路。
- **D-06:** `DEMO` 模式維持嚴格唯讀隔離，自動更新與手動覆寫僅作用於 `LOCAL` 模式，不污染範例資料。

### 3. 介面簡化與既有頁面整併（UI Simplification: DESK / VAULT / PositionDrawer）
- **D-07:** 本機報價服務在線時，`DESK` 移除常駐的「批次手動改價（`BatchQuotePanel`）」主入口，改為顯示連線狀態、10 分鐘自動更新狀態與「一鍵更新」按鈕；僅在離線或使用者主動展開覆寫時才顯示手動批次改價介面。
- **D-08:** 本機報價服務在線時，`VAULT` 的匯率區塊預設改為唯讀呈現即時抓取的 `USD/TWD`、`JPY/TWD` 匯率與更新時間／來源，收合手動輸入表單；僅在離線或手動展開「手動覆寫」時才顯示匯率輸入欄位。
- **D-09:** 本機報價服務在線時，`VAULT` 新增持股表單啟用代碼自動解析（`/api/portfolio/resolve`）：使用者僅需輸入代碼（如 `2330`、`NVDA`、`7203.T`），自動帶入市場、標的名稱與即時現價，只需填寫股數、均價與目標權重；離線時退回原本手動選擇市場與填寫名稱的流程。
- **D-10:** 本機報價服務在線時，右側滑出抽屜（`PositionDrawer`）內的單檔手動改價控制同樣收合為「手動覆寫」折疊項，避免干擾日常檢視與紀錄成交操作。

### the agent's Discretion
- 本機精簡版 Python 報價服務的檔案路徑（例如 `scripts/quote_server.py`）、預設埠號、啟動方式（npm script / PowerShell 腳本）與前端可配置 endpoint 預設值。
- 10 分鐘自動更新在瀏覽器分頁切至背景（Visibility API）或離線重試時的節流策略，以及遇到上游 HTTP 429 速率限制時的狀態提示樣式。
- 連線狀態標籤與「一鍵更新」按鈕在 Cotton / Sumi 紙材與 1px 建築格線中的細部排版。

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project & Product Direction
- `.planning/PROJECT.md` — Core value, local-first constraints, static GitHub Pages compatibility, and domain invariants
- `.planning/ROADMAP.md` — Milestone v1.1 and Phase 6 scope
- `.planning/phases/05-swing-trader-ux-and-decision-first-workflow/05-CONTEXT.md` — Locked `DESK` / `LEDGER` / `VAULT` structure, `PositionDrawer`, `BatchQuotePanel`, and Cotton/Sumi visual tokens

### External Quote Backend Reference (Porting Source)
- `~\OneDrive\文件\投資決策平台\server.py` — Reference implementation of `fetch_yahoo_chart`, `build_quote`, `_fetch_portfolio_instrument_quote`, `resolve_portfolio_instrument`, `fetch_portfolio_market_snapshot` (`GET /api/health`, `POST /api/portfolio/quotes`, `GET /api/portfolio/resolve`), and optional `yfinance` fallback

### Core Domain & UI Integration Targets
- `src/lib/portfolio.ts` — Core valuation engine, `Instrument` schema, quote/FX types, and `createManualQuote`
- `src/lib/desk.ts` — `DESK` KPI aggregation and stale quote/FX detection
- `src/App.tsx` — Application state, `localStorage` persistence, `LOCAL / DEMO` isolation, and quote/FX handlers

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/DeskView.tsx` — Primary decision view where persistent batch quote button will be replaced by live connection status + one-click refresh + 10-min auto-refresh indicator when online
- `src/components/BatchQuotePanel.tsx` — Retained for offline fallback and explicit manual override disclosure
- `src/components/VaultView.tsx` — Houses FX section (to default read-only when online with manual override disclosure) and Add Holding form (to wire `/api/portfolio/resolve` auto-fill when online)
- `src/components/PositionDrawer.tsx` — Houses single-position quick quote editor (to collapse under a "手動覆寫" disclosure when online)
- `src/components/Toast.tsx` — Lightweight status notifications for refresh results, offline fallback, and HTTP 429 notices

### Established Patterns
- Pure CSS custom properties in `src/styles.css` (Cotton / Sumi paper stock, 1px architectural grid lines, `tabular-nums`)
- Strict separation of `DEMO` state vs. `localStorage` `LOCAL` state in `src/App.tsx`
- Windows verification via `npm.cmd test` and `npm.cmd run build`

### Integration Points
- `src/App.tsx` — Add quote service health check on mount, 10-minute auto-refresh interval, manual refresh handler, and pass online/refresh state to `DeskView`, `VaultView`, and `PositionDrawer`
- New frontend API client (e.g., `src/lib/quoteApi.ts`) — Typed wrapper for `/api/health`, `/api/portfolio/quotes`, and `/api/portfolio/resolve` with timeout and graceful offline fallback
- New local backend script (e.g., `scripts/quote_server.py`) — Standalone lightweight HTTP quote/FX/resolve server ported from `投資決策平台/server.py`

</code_context>

<specifics>
## Specific Ideas

- User explicitly stated: 「拿裡面接yfinance的城市去改報價系統不要在手填了」 and requested automatic refresh every 10 minutes（「1，每10分鐘自動更新一次」).
- The external project at `~\OneDrive\文件\投資決策平台` already shares the same market (`TW`/`TWO`/`US`/`JP`) and currency (`TWD`/`USD`/`JPY`) schema conventions as Portfolio Compass.

</specifics>

<deferred>
## Deferred Ideas

- Bidirectional ledger synchronization (`GET/POST /api/portfolio` to external `portfolio_ledger.json`) — deferred to preserve local-first `localStorage` ownership in Phase 6.
- QuantGlass AI forecast streaming, macro dashboard, watchlist news, and Fibonacci target price endpoints from `投資決策平台` — out of scope for Phase 6.

</deferred>

---

*Phase: 06-simplify-ui-backend-via-investment-platform*
*Context gathered: 2026-12-10*
