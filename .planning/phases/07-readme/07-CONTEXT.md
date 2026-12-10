# Phase 7: 更新readme、縮圖以統合主視覺 - Context

**Gathered:** 2026-12-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Unify all public-facing brand visuals and repository documentation for Portfolio Compass (持倉羅盤) with the live ATELIER KŌ × Cotton & Sumi design system and implemented Phase 1 / 5 / 6 capabilities. Replace legacy Deep-Sea-Blue / Mint-Green `social-card.svg` and `favicon.svg` with Cotton paper-stock architectural brand assets, capture real desktop and mobile screenshots of the current app in Demo mode (`artifacts/ui-desktop.png`, `artifacts/ui-mobile.png`), and rewrite `README.md` to accurately reflect the current 3-view swing-trader workflow (`DESK` / `LEDGER` / `VAULT`), slide-over `PositionDrawer` trade logger, TW/INTL P&L toggle, optional local Python quote server (`start-local.bat` / `scripts/quote_server.py`), and static GitHub Pages offline fallback, while removing legacy Deep-Sea-Blue promo video links from `README.md` (without deleting repo files).

</domain>

<decisions>
## Implementation Decisions

### 1. 縮圖與品牌素材範圍（Thumbnail & Brand Assets Scope）
- **D-01:** 全面統合三類品牌與展示素材：`social-card.svg`（1200×630 OpenGraph 分享縮圖）、`favicon.svg`（64×64 網站分頁圖示），以及實機擷取的桌面／手機產品畫面截圖（`artifacts/ui-desktop.png`、`artifacts/ui-mobile.png`）。
- **D-02:** 確保 `social-card.svg` 與 `favicon.svg` 皆正確對應 `index.html` 引用並隨 Vite 建置輸出至 `dist/`（檢查根目錄與 `public/` 靜態資產複製行為，避免 GitHub Pages 上線後 404）。

### 2. 主視覺配色與圖示風格（Visual Theme & Iconography）
- **D-03:** `social-card.svg` 採 **Cotton 淺紙為主調**：紙張底色 `#ece8df`（搭配 `#e4dfd4` 層次塊）、墨黑主字 `#141413`（次要墨色 `rgba(20,20,19,0.56)`）、朱紅印點綴 `#b83218`、1px 建築格線（`rgba(20,20,19,0.14)`）與 `tabular-nums` 等寬數字語彙，與 `index.html` 的 `theme-color="#ece8df"` 及進站首屏 Cotton 風格完全一致。
- **D-04:** `favicon.svg` 採 **極簡幾何羅盤＋建築格線** 設計：Cotton 紙面底色搭配墨黑 1px 幾何羅盤與朱紅指針（`#b83218`），確保在 64×64 與 16×16 瀏覽器分頁縮小時仍銳利清晰。

### 3. README 截圖與舊宣傳影片處理（Screenshots & Legacy Promo Cleanup）
- **D-05:** 實機擷取 Demo 模式下的現行新版介面作為 `artifacts/ui-desktop.png`（桌面版）與 `artifacts/ui-mobile.png`（手機版），修復目前 README 破圖問題；同時於 `README.md` 頂部嵌入 `social-card.svg` 作為主視覺橫幅，讓開頁即呈現統一的 Cotton & Sumi 視覺。
- **D-06:** 從 `README.md` 移除舊版深海藍風格的宣傳動畫連結（`public/promo/index.html`、`artifacts/promo.mp4`、`artifacts/promo-narration.wav`）與長篇 `promo_render.py`／`promo_narration.py`／`promo_music.py` 製作教學，避免視覺與敘事割裂；repo 內既有 `public/promo/` 與 `scripts/promo_*.py` 檔案維持保留不刪除。

### 4. README 內容架構與本機報價說明（README Rewrite & Local Quote Guide）
- **D-07:** 完整重寫 `README.md` 以對齊現行產品規格：更新主視覺描述（Cotton & Sumi 雙紙材、1px 建築格線、WebGL 長虹玻璃封面）、精簡條列 `DESK`（4 欄決策表＋4 格 KPI＋市場篩選）／`LEDGER`（整股再平衡算式＋台北日期每日快照）／`VAULT`（三幣別現金、匯率管理、新增標的與 JSON 備份）、右側滑出 `PositionDrawer`（快改現價＋買賣成交紀錄自動重算均價與連動現金）、以及 TW（紅漲綠跌）／INTL（綠漲紅跌）損益色切換（與藍買／琥珀賣再平衡動作色嚴格分離）。
- **D-08:** 修正舊版「無自動報價、無匯率輸入」的過時限制，清楚區分兩種使用模式：
  1. **GitHub Pages 純靜態離線模式**：零後端、資料全存 `localStorage`，支援手動輸入現價、批次改價與手動 `USD/TWD`、`JPY/TWD` 匯率（含 3 天過期警示）。
  2. **本機選填自動報價模式**：透過 `start-local.bat` 一鍵啟動（或 `npm.cmd run quote-server` 啟動 `scripts/quote_server.py`），連線後自動抓全市場報價與匯率、每 10 分鐘自動刷新、一鍵更新並啟用新增持股代碼自動解析（`/api/portfolio/resolve`）；服務離線時無縫退回本地快取與手動輸入。

### the agent's Discretion
- `social-card.svg` 的具體構圖比例、活版排版細節與標語文案微調（維持 1200×630、Cotton 淺紙＋建築格線＋朱紅點綴）。
- 實機截圖擷取工具選擇（Playwright / headless browser）與精確視口尺寸（例如桌面 1440×900、手機 390×844）及截取 `DESK` 或 `HeroCover` 構圖細節。
- `README.md` 章節標題命名、表格排版與快速開始指令呈現方式。

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project & Product Direction
- `.planning/PROJECT.md` — Core value, local-first constraints, static GitHub Pages compatibility, and domain invariants
- `.planning/ROADMAP.md` — Milestone v1.1 and Phase 7 scope

### Visual System & Recent Feature Contracts
- `src/styles.css` — Canonical Cotton & Sumi CSS custom properties (`--bg: #ece8df`, `--bg-elev: #e4dfd4`, `--ink: #141413`, `--accent: #b83218`, `--action-buy: #1e4e8c`, `--action-sell: #9c5a14`, Sumi dark tokens, typography, 1px grid lines)
- `.planning/phases/05-swing-trader-ux-and-decision-first-workflow/05-CONTEXT.md` — Locked `DESK` / `LEDGER` / `VAULT`, `PositionDrawer`, Buy/Sell trade logger, and TW/INTL P&L toggle features to document
- `.planning/phases/06-simplify-ui-backend-via-investment-platform/06-CONTEXT.md` — Locked optional local Python quote server (`scripts/quote_server.py`), 10-min auto-refresh, symbol auto-resolution, and online/offline fallback behavior to document

### Current Assets & Entry Points
- `README.md` — Existing README to rewrite and clean up
- `index.html` — OpenGraph / Twitter meta tags (`og:image`, `theme-color`, `icon`)
- `social-card.svg` — Legacy Deep-Sea-Blue 1200×630 OG card to replace
- `favicon.svg` — Legacy Deep-Sea-Blue 64×64 favicon to replace
- `start-local.bat` — Windows one-click launcher for local Vite dev + background Python quote server
- `package.json` — Scripts (`dev`, `quote-server`, `test`, `build`, `preview`)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/styles.css` — Source of truth for exact Cotton/Sumi hex colors, font stacks, and P&L / action color tokens to mirror in `social-card.svg` and `favicon.svg`.
- `start-local.bat` & `scripts/quote_server.py` — Implemented in Phase 6 + quick task `261210-kjg`; document exact Windows one-click startup and cross-platform `npm.cmd run quote-server` + `npm.cmd run dev` usage.

### Established Patterns
- `index.html` references `./social-card.svg` and `./favicon.svg` with `<meta name="theme-color" content="#ece8df" />`.
- **Vite Static Asset Pitfall to verify during planning:** Currently `social-card.svg` and `favicon.svg` sit in the repository root rather than `public/`. Vite only copies `public/` verbatim into `dist/` unless explicitly configured in `vite.config.ts` or placed in `public/`. Planner should verify `vite.config.ts` and ensure `dist/social-card.svg` and `dist/favicon.svg` are emitted cleanly while keeping README links working.
- `artifacts/ui-desktop.png` and `artifacts/ui-mobile.png` are referenced in `README.md` but currently missing from `artifacts/`.

### Integration Points
- `README.md` (top banner + product screenshots + rewritten feature & usage sections)
- `social-card.svg` & `favicon.svg` (and `public/` copies or `vite.config.ts` alignment if needed so `dist/` ships them)
- `index.html` (verify `og:title`, `og:description`, `og:image`, `favicon` metadata stay consistent)
- `artifacts/ui-desktop.png` & `artifacts/ui-mobile.png` (fresh Demo-mode captures)

</code_context>

<specifics>
## Specific Ideas

- User wants `README.md`, `social-card.svg`, `favicon.svg`, and desktop/mobile screenshots unified under the Cotton light paper-stock aesthetic (`#ece8df` / `#141413` / `#b83218` + 1px architectural grid).
- Remove legacy Deep-Sea-Blue promo animation links and instructions from `README.md` to eliminate visual inconsistency, while leaving the underlying promo files untouched in the repository.

</specifics>

<deferred>
## Deferred Ideas

- Re-rendering `promo.mp4` / `public/promo/` in the Cotton & Sumi aesthetic — out of scope for Phase 7 (legacy promo files are kept intact in the repo and unlinked from README).
- Generating raster `social-card.png` alongside `social-card.svg` — not selected for Phase 7; can be added later if specific social platforms require PNG fallback.

</deferred>

---

*Phase: 07-readme*
*Context gathered: 2026-12-10*
