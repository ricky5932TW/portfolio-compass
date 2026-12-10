# Phase 1: Context — ATELIER KŌ × PERSONAL ARCHIVE 美學主導 UI/UX 全面重構

**Gathered:** 2026-12-09
**Status:** Ready for planning
**Scope Override:** 使用者明確指示完全忽略既有的 Phase 1（Manual FX Rate Management）、既有系統操作邏輯與既有視覺素材，改以 Google Drive 參考專案（`ATELIER KŌ` 單體長虹霧面玻璃 × `PERSONAL ARCHIVE` 畫冊秩序多頁架構）全面重構「持倉羅盤 (Portfolio Compass)」的 UI/UX，且**所有功能皆可為美學讓步**。

<domain>
## Phase Boundary

以「單體手工吹製極細霧面長虹玻璃 × 400gsm 無塗層棉紙（Cotton）／深墨紙（Sumi）活版畫冊」單一藝術母題，重構持倉羅盤的完整前端架構、視覺語彙、互動動線與資料呈現。保留本地優先靜態 React 18 + TypeScript + Vite 6 架構與 `localStorage` 儲存（零外部 3D 函式庫、無後端），但所有介面結構、導覽層級、卡片與表單互動皆以美術館策展與純粹光學觸覺為最高優先。

### Reference Sources (Downloaded Locally)
- 美學與光學規格書：`~\.gemini\antigravity\brain\36ea49ea-22d6-4e97-a210-5cc33c32c267\scratch\drive_ref\atelier_ko_doc.md`
- 多頁架構與 WebGL 實作藍本：`~\.gemini\antigravity\brain\36ea49ea-22d6-4e97-a210-5cc33c32c267\scratch\drive_ref\personal_archive\index.html`
</domain>

<decisions>
## Locked Aesthetic & UX Decisions

### 1. 單一物質世界觀與紙材系統（Paper Stock System）
- 全站嚴格限定兩種紙材主題，透過導覽列右側 `STOCK: COTTON` / `STOCK: SUMI` 即時切換並持久化至 `localStorage`：
  - **400gsm 無塗層棉紙（Cotton，預設）**：`--bg: #ece8df`, `--bg-elev: #e4dfd4`, `--ink: #141413`, `--ink-muted: rgba(20, 20, 19, 0.56)`, `--line: rgba(20, 20, 19, 0.14)`, `--panel: rgba(236, 232, 223, 0.84)`, `--accent: #b83218`
  - **深墨紙（Sumi）**：`--bg: #0c0d0f`, `--bg-elev: #14161a`, `--ink: #efece6`, `--ink-muted: rgba(239, 236, 230, 0.54)`, `--line: rgba(239, 236, 230, 0.14)`, `--panel: rgba(12, 13, 15, 0.84)`, `--accent: #df5b38`
- 全站覆蓋極細微棉紙纖維噪點層（`radial-gradient(var(--ink) 0.5px, transparent 0.5px)`, `background-size: 6px 6px`, `opacity: 0.035`）。
- **絕對禁止**：厚重圓角陰影、霓虹發光、傳統看盤軟體雜亂色塊或過多高彩度標籤；所有容器以 `1px solid var(--line)` 建築格線界定。

### 2. 字體秩序與數值對齊
- `--font-sans`: `"Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Noto Sans TC", "PingFang TC", sans-serif`
- `--font-serif`: `"Georgia", "Noto Serif TC", "Songti TC", serif`（用於內頁大標題 `page-title` 與重點引文 `pull-quote`）
- `--font-mono`: `"JetBrains Mono", "SFMono-Regular", Menlo, Monaco, Consolas, monospace`（用於導覽列、Metadata、Eyebrow、數據規格表與所有金額／權重／股數，並啟用 `font-variant-numeric: tabular-nums`）。

### 3. View 0：全螢幕 WebGL 單體長虹霧面玻璃封面（Hero Cover）
- 零外部 3D 依賴，純原生 WebGL Fragment Shader + `1600×1000` 離屏 Canvas 2D 海報貼圖（`u_art`），`dpr = Math.min(window.devicePixelRatio || 1, 2)`。
- **鎖定 11 項黃金預設參數（`PRESET`）**：
  - `ribFreq: 220`, `ribWarp: 2.15`, `driftSpeed: 0.20`, `contactRadius: 0.90`, `openRate: 0.450`, `recoveryRate: 0.004`, `recoveryIrreg: 1.80`, `refraction: 0.005`, `frostBlur: 0.002`, `chroma: 0.0025`, `frostVeil: 0.28`
- 保留核心物理演算法：4 階 2D fBM 實時肋條扭曲、14 節點異步流體拖尾（`u_trail[14]`）、五次平滑漸變（$C^2$ Smootherstep）、9-Tap 非等向性高斯霧面擴散、域扭曲不規則水氣回復、克制色散與高光脊線。
- 保留開局 0.5 秒呼吸光流鉤子（Zero-Text Affordance）、底部 `↻ 呼吸光流 BREATH` 重播鍵、右下角主 CTA 按鈕（進入資產索引），以及滾輪向下（`deltaY > 28`）自然進入內頁。
- 封面離屏海報動態反映目前組合狀態（巨幅標題 `PORTFOLIO` / `COMPASS`、總資產台幣估值、核心持倉前 3 筆索引列、羅盤幾何準星與目前模式／紙材資訊），離開封面後立即暫停 WebGL 渲染迴圈以維持內頁零負擔。

### 4. 常駐極簡導覽列與 670ms 純粹光學過場（Optical Curtain）
- 頂部固定 `60px` 導覽列（`top-nav`，`backdrop-filter: blur(14px)`），換頁期間完全穩定常駐不閃動。
- 光學過場光幕（`.optical-curtain`）限定於 `top: 60px` 以下，無轉場文字、無假 Loading：
  - `0–320ms`：舊頁微幅後退失焦（`scale(0.976) translateY(-7px) blur(5px)`）融入橫向漂移長虹光幕。
  - `320ms`：當幀切換目標視圖並重置捲動位置。
  - `320–670ms`：新頁自 `pre-enter` 平滑貼合顯影、光幕退散。

### 5. 內頁「材質退場、秩序留場」與功能精簡（Aesthetics First）
- 所有內頁統一使用 `inner-shell`（`max-width: 1200px`）與雙欄畫冊格線 `editorial-grid`（`240px 1fr`, `gap: 56px`，行動版 `<= 820px` 折疊為單欄），左側為 `sticky` Metadata / 篩選欄（`side-col`），右側為 1px 格線主內容區。
- **重構後的 5 個核心視圖（取代所有舊版儀表板與複雜表單）**：
  1. **COVER（首頁封面）**：全螢幕 WebGL 長虹玻璃互動海報，撥開霧面顯影總資產與核心持倉概況。
  2. **HOLDINGS（資產索引，對應 `WORKS`）**：左側顯示組合總值、現金比例、市場篩選（`ALL` / `TW` / `US` / `JP` / `CASH`）；右側 2 欄畫冊卡片網格，每張卡片頂部為 16:10 幾何配置視覺（依該標的實際 vs 目標權重程序化繪製 SVG）並覆蓋微霧長虹玻璃（`.thumb-flute-veil`），Hover 時平滑貼合顯影，點擊進入單一標的詳情。
  3. **DETAIL（標的詳情，對應 `CASE STUDY`）**：頂部 280px 捲動驅動長虹玻璃頁首（隨捲動進度清除霧面，角標顯示 `AIR GAP mm`）；下方為 3 欄等寬數據規格表（`spec-grid`：現值／目標權重／建議調整股數）、簡潔再平衡論述與單一標的精簡編修／刪除操作。
  4. **REBALANCE（再平衡與紀錄，對應 `RESEARCH`）**：手風琴列表（`.note-list` / `.note-row`），列出需調整標的之建議動作（`BUY` / `SELL` / `HOLD`）與每日快照歷史摘要，點擊展開細部計算與偏離度說明。
  5. **ARCHIVE / VAULT（資料與設定，對應 `ABOUT`）**：將所有管理功能（新增持倉、現金與匯率微調、切換 Demo / 本地模式、JSON 匯出／匯入／清空）集中收納於此靜謐頁面，絕不以雜亂工具列或常駐浮動表單破壞前四個閱覽視圖的美術館秩序。

### 6. 核心不變量與相容性
- 保留既有純計算引擎（`src/lib/portfolio.ts`、`src/lib/history.ts`）之 `differenceTwd = currentValueTwd - targetAmountTwd` 與整股再平衡核心公式，確保既有與新增 Vitest 測試通過。
- 所有變更須通過 `npm.cmd test` 與 `npm.cmd run build`。
- 規劃過程中若有疑問，一律以純文字直接輸出，不呼叫互動式選項工具。
</decisions>

<specifics>
## Specific Ideas & Visual Details to Preserve
- 卡片縮圖微霧長虹玻璃：預設 `blur(2.2px)` + 垂直重複細條紋遮罩（`opacity: 0.88`），Hover 時 0.5s–0.65s 緩動清除至清晰並微幅放大 `scale(1.035)`。
- 詳情頁捲動清除頁首：捲動 `0–240px` 線性驅動 `opacity` 由 `1.0` 降至 `0.0`，並即時更新 `AIR GAP 14.0 mm` → `INTIMATE CONTACT // AIR GAP 0.0 mm`。
- 輕量 Toast 通知（底部置中深底反白等寬字）取代侵入式瀏覽器 `alert()`。
</specifics>

<deferred>
## Deferred / Intentionally Sacrificed for Aesthetics
- 舊版複雜多色圓餅圖、多層次看盤儀表板卡片、常駐表單與高密度紅綠損益區塊（全部以 1px 建築格線與程序化極簡幾何 SVG 取代）。
- 舊版 Phase 1–4 的漸進式修補路線（本階段直接進行美學優先的整體 UI/UX 架構重構）。
</deferred>
