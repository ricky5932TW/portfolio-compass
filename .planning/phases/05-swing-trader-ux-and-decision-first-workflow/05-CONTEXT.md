# Phase 5: Swing-Trader UX and Decision-First Workflow - Context

**Gathered:** 2026-12-09
**Status:** Ready for planning

<domain>
## Phase Boundary

Transform Portfolio Compass's inner pages (`HoldingsView` 2-col gallery cards, `HoldingDetailView`, `RebalanceView`, `VaultView`) into a calm, decision-first workflow for swing traders (波段交易者), keeping the WebGL `HeroCover` entry and Cotton/Sumi architectural editorial aesthetic while upgrading inner views to a scannable decision table, slide-over position drawer, batch quote updates, and trade-execution logging. Strictly 100% local-first (`localStorage` + JSON backup), preserving `differenceTwd = currentValueTwd - targetAmountTwd` and existing `Instrument` schema compatibility.

</domain>

<decisions>
## Implementation Decisions

### 1. 進站首屏與導覽結構（Landing & Navigation）
- **D-01:** 維持 `HeroCover`（全螢幕 WebGL 單體長虹霧面玻璃封面）為預設進站首屏，維持波段交易的從容節奏（非高頻看盤）。
- **D-02:** 內頁重整為 3 頁結構：`DESK`（決策主頁＋持倉決策表）、`LEDGER`（整股再平衡詳細算式＋台北時間每日快照紀錄）、`VAULT`（現金、匯率、新增標的與 JSON 備份管理）。
- **D-03:** 點擊單一持倉列時以**右側滑出抽屜（Slide-over Drawer）**呈現詳情與編修表單，不離開主列表以便連續檢視與更新多檔標的。
- **D-04:** 頂部導覽列（`TopNav`）常駐 `LOCAL / DEMO` 狀態切換鈕，一眼確認目前操作的是本機真實部位或範例資料。

### 2. 美學延續與資訊密度（Aesthetic & Density Balance）
- **D-05:** 完整延續 Phase 1 的 Cotton / Sumi 雙紙材系統與 1px 建築格線，將內頁持倉從雙欄大縮圖卡片改為高可讀性活版決策表。
- **D-06:** 保留 `HeroCover` 全螢幕長虹玻璃與 670ms `OpticalCurtain` 換頁光幕；內頁決策表移除長虹霧面遮罩，確保數字直接清晰判讀。
- **D-07:** 支援台股（紅漲綠跌）與國際（綠漲紅跌）未實現損益色彩模式切換並持久化至 `localStorage`，且嚴格與再平衡動作色（藍買 `BUY`／琥珀賣 `SELL`）語意分離。
- **D-08:** 行動裝置（360px–390px）將決策表自動轉換為緊湊單欄決策列（2–3 行顯示標的、動作徽章、偏離與損益），免水平捲動。

### 3. 波段決策訊號與指標（Decision Signals & Metrics）
- **D-09:** `DESK` 頂部設置 4 格決策 KPI 摘要條：總資產（含總未實現損益%）、待執行再平衡筆數與總偏離額、現金水位（實際 vs 目標%）、報價／匯率過期警示。
- **D-10:** `DESK` 持倉決策表預設依「需執行動作優先（`BUY`/`SELL` 先於 `HOLD`）→ 偏離台幣金額絕對值降冪」排序，並提供市場篩選（`ALL` / `TW` / `US` / `JP`）與「僅看需調整（ACTIONABLE ONLY）」快速切換。
- **D-11:** 桌面版持倉決策表採精簡 4 欄：標的（代碼／名稱／市場）｜市值與未實現損益%｜實際／目標權重｜整股建議動作（`BUY`/`SELL`/`HOLD` + 股數）；均價（`averageCost`）、目標價（`targetPrice`）與距目標價空間（`targetPriceGapPct` / `targetPriceGapFromCostPct`）收納於右側抽屜。
- **D-12:** 維持既有 `Instrument` 資料結構，不新增 `stopLossPrice` 或 `thesis` 欄位，直接重用既有 `targetPrice` 與 `targetPriceGapPct`，確保 JSON 備份完全向後相容 — **Reversibility:** reversible — 未來如需擴充選填欄位可無痛以 optional field 加入。

### 4. 操作與部位更新動線（Quick-Action & Trade Workflow）
- **D-13:** 手動報價採雙軌更新：右側抽屜支援單檔快改現價，同時於 `DESK` 提供「批次更新報價」面板（一次檢視與更新全部持倉現價與報價日期）。
- **D-14:** 右側抽屜內建「紀錄買／賣成交」快捷模式：輸入成交股數與成交價，自動重算新總股數與加權平均成本（買入時依原持有成本與新買入成本加權平均；賣出時維持原均價、扣減股數並防呆禁止賣超），並提供選項同步扣減／增加對應幣別現金儲備。
- **D-15:** 手動報價或匯率超過 3 天未更新時，於 `DESK` 頂部 KPI 條與該標的列顯示低調過期標記，點擊可直達批次報價更新面板或 `VAULT` 匯率區塊。
- **D-16:** `DEMO` 模式可完整檢視 `DESK` 決策表、篩選、右側抽屜與 `LEDGER` 算式，但所有編輯／改價／成交操作鎖定唯讀，並提供一鍵切換至 `LOCAL` 模式的引導。

### the agent's Discretion
Exact layout proportions of the 4-cell KPI strip, drawer width/animation easing, batch quote editor modal/panel presentation, and keyboard shortcuts (e.g., `Escape` to close drawer).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project & Product Direction
- `.planning/PROJECT.md` — Core value, local-first constraints, and domain invariants
- `.planning/ROADMAP.md` — Milestone v1.1 and Phase 5 scope

### Aesthetic & Motion Specification
- `.planning/phases/01-manual-fx-rate-management/01-CONTEXT.md` — Locked ATELIER KŌ × Cotton/Sumi paper stock tokens, typography, HeroCover preset, and 670ms OpticalCurtain motion spec

### Core Domain & History Engine
- `src/lib/portfolio.ts` — Core valuation engine, `Instrument` schema, `recommendWholeShareTrade`, `targetPriceGapPct`, `targetPriceGapFromCostPct`, `createManualQuote`
- `src/lib/history.ts` — Taipei-date `DailySnapshot` recording

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/HeroCover.tsx` & `src/lib/webglFlutedGlass.ts` — Preserved as default landing cover
- `src/components/OpticalCurtain.tsx` — Preserved 670ms route transition curtain
- `src/components/TopNav.tsx` — Extend with `DESK` / `LEDGER` / `VAULT` routes, persistent `LOCAL / DEMO` toggle, and P&L color mode toggle (or place P&L toggle in TopNav/Vault)
- `src/components/RebalanceView.tsx` — Evolve into `LEDGER` view (rebalance breakdown + daily snapshots)
- `src/components/HoldingDetailView.tsx` — Refactor core position metrics, edit form, and manual quote controls into the right slide-over Drawer
- `src/components/VaultView.tsx` — Keep `isFxStale` (>3 days helper) and centralized cash/FX/backup management
- `src/components/Toast.tsx` — Lightweight monospace toast notifications
- `src/lib/portfolio.ts` — Existing pure valuation and trade recommendation functions

### Established Patterns
- Pure CSS custom properties in `src/styles.css` (`--bg`, `--bg-elev`, `--ink`, `--ink-muted`, `--line`, `--panel`, `--accent`, `tabular-nums`, `1px solid var(--line)`)
- Strict separation of Demo state vs. `localStorage` local state in `src/App.tsx`
- Windows verification via `npm.cmd test` and `npm.cmd run build`

### Integration Points
- `src/App.tsx` route state (`cover` | `desk` | `ledger` | `vault`), selected drawer holding index, `pnlColorMode` persistence, batch quote apply handler, and trade execution handler (updating `doc.holdings` + optionally `doc.cash[currency]`)

</code_context>

<specifics>
## Specific Ideas

- User explicitly emphasized: 「還是封面優先，沒有要追高速高頻」 — the UX should feel deliberate, calm, and disciplined for swing trading rather than frantic day-trading UI.
- Keep desktop table clean at 4 columns; keep secondary metrics (average cost, target price, target price gap) inside the slide-over drawer.

</specifics>

<deferred>
## Deferred Ideas

- Optional `stopLossPrice` and `thesis` fields on `Instrument` (explicitly deferred to keep schema unchanged in Phase 5).
- High-frequency live streaming quotes or automated broker execution (out of scope per local-first static architecture).

</deferred>

---

*Phase: 05-swing-trader-ux-and-decision-first-workflow*
*Context gathered: 2026-12-09*
