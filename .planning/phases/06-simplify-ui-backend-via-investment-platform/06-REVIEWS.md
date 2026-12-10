---
phase: 6
reviewers: [antigravity]
reviewed_at: 2026-12-10T14:20:00+08:00
plans_reviewed: [06-01-PLAN.md, 06-02-PLAN.md, 06-03-PLAN.md]
review_mode: direct-source-grounded
plan_author: neon
---

# Cross-AI Plan Review — Phase 6

> **Reviewer note:** 本文件由目前 session 直接執行 source-grounded review（計畫由 neon 製作）。原 `/gsd-review --phase 6 --all` 的外部 CLI lanes 均不可用（antigravity headless 因 `command` 權限被拒），證據保存在 `.review-diagnostics/20261210T061215Z-gsd-review-9e79ae29/`。以下 findings 均已對照實際原始碼驗證。

## 06-01

### Summary

將 `投資決策平台/server.py` 的 stateless 報價邏輯移植為 `scripts/quote_server.py`（port 4173、stdlib Yahoo v8 主路徑、可選 `yfinance` fallback），並以離線 `unittest` 驗證。這是三份計畫的地基，porting 範圍與 D-01/D-02/D-03 對齊良好。

### Strengths

- **Stateless 保證可驗證**：acceptance 要求原始碼零 `portfolio_ledger.json` 引用 + POST 不寫檔（[06-01-PLAN.md](file:///<repo>/.planning/phases/06-simplify-ui-backend-via-investment-platform/06-01-PLAN.md) L156-157），與 D-02「`localStorage` 仍為唯一所有者」一致。
- **SSRF 面已收斂**：`YAHOO_HOSTS` allowlist + `SYMBOL_RE` 驗證 + URL-encode（T-06-01），user input 無法 redirect 到任意 host；CORS `*` 與來源 `server.py:3025-3028`（`Allow-Origin: *`、`Allow-Methods: GET, POST, DELETE, OPTIONS`、`Max-Age: 600`）逐字對齊。
- **429 分類正確**：429 不觸發 `yfinance` fallback（L104、L148），避免限流時雪上加霜；health/contracts 測試矩陣完整（cross-rate、1mo fallback、400/413、AUTO TW/JP/US）。
- **Port coexist 主張屬實**：來源 `server.py:3361` `--port default=4173`，前端打同一 port 可直接接既有服務，此 ergonomic 決策成立。

### Concerns

- **[MEDIUM] `CACHE_TTL = 60.0` 與前端 10 分鐘節奏未對齊說明**：後端快取 60 秒、前端 600 秒刷新，意味每次前端刷新幾乎必定穿透後端快取打 Yahoo，60s TTL 僅在 1 分鐘內重複請求時有效。計畫未明言此為刻意（防 upstream 429），executor 可能誤以為有快取保護。建議在 plan 註明「60s 僅防短時間重複請求」或改為 300s。
- **[MEDIUM] `ThreadPoolExecutor` workers 未定值**：T-06-02 要求「cap workers」，但 Task 1 未給數字（[06-01-PLAN.md](file:///<repo>/.planning/phases/06-simplify-ui-backend-via-investment-platform/06-01-PLAN.md) L185）。持倉數十檔時無上限 fan-out 仍可能觸發 Yahoo 429。應明確寫入（例如 `max_workers=8`）。
- **[LOW] `python` vs `python3`/`py` 啟動指令**：`package.json` script 用 `python scripts/quote_server.py`（[package.json](file:///<repo>/package.json) 現有 scripts 均以 `vite --host 127.0.0.1` 等跨平台寫法為主）。Windows 上 `python` 通常可透過 py launcher 解析，但計畫應在 acceptance 註明需在 Windows PowerShell 實測 `npm.cmd run quote-server`，避免部分機器只有 `py`。
- **[LOW] OPTIONS 測試僅查 `Allow-Methods` 含 POST 與 `Allow-Headers` 含 Content-Type**：未斷言 `Access-Control-Max-Age: 600`（來源 L3028 有此 header，計畫 L74 有列）。補一條斷言即可，成本極低。

### Suggestions

- Task 2 補測 `GET /api/portfolio/resolve` 的 `market` 明確傳入（如 `symbol=2330&market=US` 應 404 或不誤判 TW），覆蓋 AUTO 之外的分支。
- 在 `must_haves.truths` 增列後端無狀態之外的硬性邊界：5d 與 1mo 皆空時回傳 per-symbol error 而非整體 500（現僅在 Task action 描述，acceptance 未鎖定）。

### Risk Assessment

**LOW–MEDIUM.** Porting 邊界清楚、測試矩陣完整，主要風險是參數未定值（workers、TTL 意義）導致實作時自由發揮。補上數字即可降為 LOW。

---

## 06-02

### Summary

建立 typed `quoteApi.ts`（health / quotes / resolve + 防禦性 `mergeLiveMarketSnapshot`）與 `useQuoteSync` hook（mount probe、10 分鐘 interval、Visibility API、DEMO 隔離），並改 `handleAddHolding(instrument, initialQuote?)` 將即時價寫入 `realSnapshot.quotes` 而非 `manualPriceOverride`。設計正確避開了 `06-RESEARCH.md` L147-163 指出的最大陷阱。

### Strengths

- **Override 陷阱處理正確且有源碼依據**：`evaluatePortfolio` 在 [src/lib/portfolio.ts](file:///<repo>/src/lib/portfolio.ts#L231) 為 `instrument.manualPriceOverride ?? snapshot.quotes.find(...)`，計畫將新持倉寫入 `realSnapshot.quotes`（[06-02-PLAN.md](file:///<repo>/.planning/phases/06-simplify-ui-backend-via-investment-platform/06-02-PLAN.md) L166）確保 10 分鐘自動刷新能持續更新，不被 override 鎖死。
- **Partial FX 防禦完整**：merge 僅在 `USD > 0 && JPY > 0` 才換 `previous.fx`（L117），守住 [src/App.tsx](file:///<repo>/src/App.tsx#L85-L98) `isValidFxRates` 與 `isSavedSnapshot`（L100-113）的 persistence 不變式，避免壞 fx 寫進 `STORAGE_SNAPSHOT_REAL` 後重啟被判無效。
- **DEMO 雙重守衛**：dispatch 與 async completion 都查 `modeRef.current === 'real'`（L157），涵蓋「切換到 demo 時請求在飛」的競態，這是此類 hook 最常見的洩漏點。
- **Timer 穩定性**：`holdingsRef` 避免編輯持倉時重置 10 分鐘計時器（L151），且空 holdings 仍 fetch 以取 FX（L155），對應 RESEARCH L170 的設計。

### Concerns

- **[HIGH] `initialQuote` upsert 的持久化時序未交代**：`handleAddHolding` 現行簽名 `(instrument: Instrument)` 在 [src/App.tsx](file:///<repo>/src/App.tsx#L411-L412)，success 後呼叫 `setRealDoc(candidate)`。計畫要求同時 `setRealSnapshot` upsert `initialQuote`（L166），但未明言兩次 setState 的順序與失敗回滾：若 `setRealDoc` 成功而 snapshot upsert 失敗（或反之），會留下「有持倉無報價」或「有孤兒報價」狀態。雖然後續自動刷新會自癒，但新持倉在首次手動刷新前會顯示缺少行情。建議 acceptance 明訂：upsert 失敗不影響 add 成功（return 值契約不變），且 quoteKey 必須用 `quoteKey(initialQuote.market, initialQuote.symbol)` 與 `evaluatePortfolio` 的 `toUpperCase` 比對一致（[src/lib/portfolio.ts](file:///<repo>/src/lib/portfolio.ts#L68) `quoteKey` 已 trim+upper，L231 亦 upper，計畫 L116 有用 quoteKey，合格）。
- **[MEDIUM] `mergeLiveMarketSnapshot` 的 `errors` 覆蓋語意**：L118 回傳 `errors: incoming.errors`，即每次刷新以最新 errors 取代 `previous.errors`。429 時 errors 會灌入多筆 symbol 錯誤，snapshot 持久化後 `isSavedSnapshot` 僅要求 `errors` 為陣列（[src/App.tsx](file:///<repo>/src/App.tsx#L111)），無數量風險；但 UI 若渲染 errors 清單，舊的成功訊息會消失。此為可接受取捨，建議在 plan 註明刻意行為，避免 executor 猜測。
- **[MEDIUM] `shouldRunAutoRefresh` 的 `lastSyncAttemptMs` 初始值**：mount 時 `lastSyncAttemptMsRef` 為 0，首 tick（10 分鐘後）必然超過間隔而刷新；但若 mount health probe 已成功刷新一次（[06-02-PLAN.md](file:///<repo>/.planning/phases/06-simplify-ui-backend-via-investment-platform/06-02-PLAN.md) L160），下一個 interval tick 到來時 `nowMs - lastSyncAttemptMs` 是「距上次 attempt」而非「距上次成功」——429 失敗後 attempt 時間已更新，下個 tick 要再等滿 10 分鐘才重試。此節流對 upstream 友善，但計畫未明言，建議 acceptance 鎖定「以 attempt 時間計」避免實作漂移。
- **[LOW] `refreshLiveQuotes` 空 holdings 時的 toast**：L158 `LIVE QUOTES UPDATED // ${result.quotes.length} QUOTES` 在零持倉時顯示 0 QUOTES，使用者可能困惑。建議空 holdings 時改提示 FX 已更新。

### Suggestions

- `fetchPortfolioQuotes` 驗證應同時拒絕 `price` 非有限值與 `currency` 與 `MARKET_CURRENCY_MAP`（[src/lib/portfolio.ts](file:///<repo>/src/lib/portfolio.ts#L83-L85)）不符的 quote，避免後端 bug 汙染 TW 持倉的 USD 價格。
- `checkQuoteServiceHealth` 回傳型別建議含 `service` 欄位，讓前端能區分「4173 上跑的是別的服務」（例如投資決策平台 server.py 本尊與 quote_server 契約相同則無礙，但誤入其他本機服務時可避免誤判 online）。

### Risk Assessment

**MEDIUM.** 架構正確，主要風險在新舊簽名遷移（`handleAddHolding` 第二參數）與雙寫時序。釐清時序契約後風險可控。

---

## 06-03

### Summary

Wave 3 將 DeskView / VaultView / PositionDrawer 在線時改為唯讀 + override disclosure，並接上 `handleResolveSymbol` / `handleClearManualFx` / `handleClearManualQuote`。以 optional props（預設 offline 行為）擴充元件，向後相容既有 40 項 SSR 測試（如 [tests/editorial-views.test.ts](file:///<repo>/tests/editorial-views.test.ts#L139) `toContain('BATCH QUOTES')`、L189 `toContain('QUICK QUOTE')`、L318/L336 `toContain('MANUAL FX')`）。

### Strengths

- **向後相容策略正確**：所有新 props optional 且預設 `false`（[06-03-PLAN.md](file:///<repo>/.planning/phases/06-simplify-ui-backend-via-investment-platform/06-03-PLAN.md) L119、L162、L175），既有測試的 `createElement(DeskView, {...})` 不傳新 props 仍走 offline 分支，斷言不破。
- **清除 override 路徑與既有機制一致**：`handleClearManualFx` 用 `setManualFx(null)`（既有清除路徑在 [src/App.tsx](file:///<repo>/src/App.tsx#L608) 與 L280 `removeItem(STORAGE_MANUAL_FX)`），`handleClearManualQuote` 沿用 `delete updated.manualPriceOverride` 模式；均有 `mode === 'demo'` 守衛（T-06-07）。
- **XSS 面已封**：resolved `name/symbol/source` 走 React JSX text escaping + `encodeURIComponent`（T-06-06），無 `dangerouslySetInnerHTML`。
- **Drawer 收合 reset 時機正確**：`quickOverrideOpen` 在既有 `useEffect([holdingIndex, instrument?.symbol, isOpen])`（[src/components/PositionDrawer.tsx](file:///<repo>/src/components/PositionDrawer.tsx#L100)）重置，切換持倉不會殘留展開狀態。

### Concerns

- **[HIGH] `fxSourceLabel` 改寫會與既有測試衝突面未被計畫點名**：現行 [src/components/VaultView.tsx](file:///<repo>/src/components/VaultView.tsx#L86) 為 `fx.source !== 'MANUAL FX' ? \`MANUAL FX · ${fx.source}\` : 'MANUAL FX'`，測試 L318/L336 以 `source: 'MANUAL FX'` 斷言包含 `'MANUAL FX'`。計畫 L166 要求「live FX 不加 `MANUAL FX ·` 前綴，除非 override 或 offline」——offline 測試渲染時 `quoteServiceOnline` 預設 false，仍走舊 label，故測試可保；但 Task 3 的新斷言（L221）要求 online readonly grid 同時出現，而 grid 的 `SOURCE` 欄位若顯示 live source（如 `K棒即時匯率 (Yahoo)`）則不含 `MANUAL FX`，新測試未斷言此點。建議明確：online 且 `hasManualFxOverride=false` 時 label 為純 `fx.source`，並在新測試補 `not.toContain('MANUAL FX ·')`，避免 executor 把舊前綴邏輯誤植到 online 分支。
- **[MEDIUM] `handleClearManualQuote` 依賴 `realDoc.holdings[index]` 快照**：計畫 L186 以閉包捕獲 `realDoc.holdings` 找 target 再 `delete`。Drawer 的 `holdingIndex` 是原始 index（[src/components/PositionDrawer.tsx](file:///<repo>/src/components/PositionDrawer.tsx#L14)），若使用者在 Drawer 開啟期間刪除其他持倉導致 index 位移，清除可能作用到錯誤標的。既有 `handleDeleteHolding`（[src/App.tsx](file:///<repo>/src/App.tsx#L441-L452)）亦有同等index模型，故屬既有架構限制而非本計畫新增缺陷；建議至少在 handler 內以 `market+symbol` 二次核對 target 與 Drawer 傳入一致，不符則 no-op 並 toast。
- **[MEDIUM] `onResolveSymbol` 回傳型別與 06-02 契約需對齊**：06-03 L93 宣告 `onResolveSymbol?: (...) => Promise<QuoteResolveResult>`，06-02 L98 的 `QuoteResolveResult` 為 `{ ok: true, instrument } | { ok: false, status, error, rateLimited }` 的 discriminated union。計畫 L170 以 `res.ok` narrow 取 `res.instrument` 正確，但 App 層 `handleResolveSymbol`（L187）在 demo 時回 `{ ok: false, status: 403, ... }`，而 VaultView 的 `handleResolveSymbol` 又在 `mode === 'demo'` 時 guard 不呼叫——雙層 guard 無害，但 status 403 這條路徑永遠不可達，建議在 plan 註明僅為型別完備，避免 executor 誤以為需處理。
- **[LOW] Task 3 的 `SAVE MANUAL FX` / `SAVE QUOTE` 隱藏斷言依賴 `state` 初始值**：L221/L223 斷言 collapsed 時不渲染 `SAVE MANUAL FX`（現行按鈕在 [src/components/VaultView.tsx](file:///<repo>/src/components/VaultView.tsx#L301)) 與 `SAVE QUOTE`（[src/components/PositionDrawer.tsx](file:///<repo>/src/components/PositionDrawer.tsx#L262))。SSR `renderToStaticMarkup` 執行初始 render，`fxOverrideOpen=false` / `quickOverrideOpen=false` 初始值可保此斷言成立，合格；但 hander 的 `aria-expanded` 屬互動態，SSR 無法驗證，計畫未宣稱可測，OK。

### Suggestions

- DeskView online 分支的 `重試連線`（L129）與 `一鍵更新` 共用 `onRefreshQuotes`，但 offline 時 `onRefreshQuotes` prop 未傳則按鈕不渲染——建議 acceptance 明訂 App 層必傳，使 GitHub Pages 訪客（health probe 必 fail）永遠走 offline 分支且無重試按鈕閃爍。
- `formatSyncTime` 應註明使用 `Asia/Taipei` 時區（`toLocaleTimeString('zh-TW', { timeZone: 'Asia/Taipei' })`）而非瀏覽器本地時區，否則海外使用者看到的 HH:MM 與 `asOf`（Taipei 日期）不一致。計畫 L121 寫「local/Taipei」二擇一未定，宜鎖定 Taipei。

### Risk Assessment

**MEDIUM.** 向後相容設計穩固，多數風險在 label 邏輯與 index 信任兩個細節。補上 `MANUAL FX ·` 前綴的可測斷言與 index 核對即可執行。

---

## Consensus Summary

### Agreed Strengths

- 三份計畫對 D-01..D-10 的覆蓋完整且無越界（06-01 後端、06-02 client/sync、06-03 UI），wave 依賴 06-01 → 06-02 → 06-03 與檔案所有權不重疊（App.tsx 在 06-02 與 06-03 皆修改，但 06-03 明示複用 06-02 的 `useQuoteSync` 回傳值）。
- 以 optional props 預設 offline 行為保住既有 40 項測試，及手動 override 優先的既有語意（[src/lib/portfolio.ts](file:///<repo>/src/lib/portfolio.ts#L231)）不被推翻。
- `localStorage` 唯一所有權（D-02）由後端 stateless + 前端 merge 防禦（partial FX、quoteKey upsert）雙重守住。

### Agreed Concerns

- **跨計畫契約細節未鎖定**（三份計畫共同）：後端 TTL/workers 參數、429 後的 attempt 節流語意、`initialQuote` 雙寫時序與失敗契約，都在 action 描述層級而非 acceptance 層級，executor 自由發揮空間偏大。
- **429 韌性**：前端保留快取（06-02 L99、L158）與後端不喚起 yfinance（06-01 L104）方向一致，但缺一項端到端斷言——「429 時 `realSnapshot` 內容與刷新前 byte-equal」——目前僅以單測分段覆蓋。

### Divergent Views

- **時區呈現**：06-03 `formatSyncTime` 的「local/Taipei」未定（research 未表態），reviewer 傾向鎖定 `Asia/Taipei`（與 `asOf` 同基準），executor 若選 local 時區，跨時區使用者會看到同步時間與報價日期錯位。
- **`handleResolveSymbol` 雙層 guard**：App 層 403 與 VaultView guard 重複，reviewer 認為保留無害但應註明不可達；若 neon 團隊傾向單層，亦可接受，但需在 plan 寫明 owner 層級。

### Overall Verdict

**LOW–MEDIUM 風險，可執行，但建議先以 `$gsd-plan-phase 6 --reviews` 吸收兩項 HIGH（06-02 雙寫時序、06-03 `fxSourceLabel` 前綴契約）與上述參數未定值項，再進 `/gsd-execute-phase 6`。** 計畫的架構判斷（stateless 後端、optional props 相容策略、resolve 價寫入 snapshot 而非 override）經原始碼驗證均正確，主要待補的是契約明細而非設計變更。
