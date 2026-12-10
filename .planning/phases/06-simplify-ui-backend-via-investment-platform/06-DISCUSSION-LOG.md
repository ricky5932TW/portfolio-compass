# Phase 6: 使用投資決策平台簡化介面與後端接口 - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-10
**Phase:** 06-simplify-ui-backend-via-investment-platform
**Areas discussed:** 報價後端移植與架構, 報價自動更新行為, 介面簡化（批次改價與匯率表單）, 介面簡化（新增標的與右側抽屜）

---

## 報價後端移植與架構

| Option | Description | Selected |
|--------|-------------|----------|
| 移植精簡版 Python 報價服務進本專案 | 抽離投資決策平台 server.py 的報價／匯率／代碼解析邏輯（純 Yahoo Finance v8 API，可選 yfinance 備援）作為本機輕量後端，前端一鍵自動抓報價與匯率；若離線或在 GitHub Pages 靜態開啟則退回手動輸入 | ✓ |
| 移植並完全改為本機後端模式 | 將報價服務放進本專案且改以自動報價為主，不再維護純靜態手動報價流程（需啟動本機服務才能更新報價） | |
| 移植 Python 腳本＋GitHub Actions 定時產出靜態報價 JSON | 本機可即時抓，部署到 GitHub Pages 時也由排程定期更新報價檔，無需自架後端 | |

**User's choice:** 移植精簡版 Python 報價服務進本專案 (Recommended)
**Notes:** 使用者指定外部專案 `~\OneDrive\文件\投資決策平台` 並說明「拿裡面接 yfinance 的程式去改報價系統不要再手填了」。檢視 `server.py` 後確認即時報價與 USD/JPY 匯率主路徑為純 Python 標準庫呼叫 Yahoo Finance v8 API，`yfinance` 為備援機制，移植為選填本機報價服務以維持 GitHub Pages 靜態相容與本機 `localStorage` 帳本主權。

---

## 報價自動更新行為

| Option | Description | Selected |
|--------|-------------|----------|
| 進站自動偵測＋一鍵更新＋離線快取退路 | 進站自動偵測本機服務並刷新一次報價與匯率＋提供手動「一鍵更新」按鈕，刷新結果寫入本地快取，離線時沿用最後快取並退回手動輸入 | ✓ |
| 僅手動一鍵更新 | 僅在點擊「一鍵更新」時才向本機服務抓取報價與匯率（進站不自動發請求，維持開啟即呈現） | |
| 進站自動刷新＋保留手動覆寫價 | 進站自動刷新＋一鍵更新，但若特定標的曾設定手動覆寫價則預設保留不覆蓋，需手動清除覆寫才恢復自動報價 | |

**User's choice:** 1，每10分鐘自動更新一次
**Notes:** 在選項 1 的進站自動偵測與一鍵更新基礎上，加上每 10 分鐘自動更新一次的定時刷新機制。

---

## 介面簡化：批次改價與匯率表單

| Option | Description | Selected |
|--------|-------------|----------|
| 在線時收合手動輸入，改以一鍵更新與連線狀態取代 | 本機報價服務在線時，DESK 移除常駐的「批次手動改價」入口（改為一鍵刷新＋10 分鐘自動更新狀態），VAULT 匯率區預設唯讀顯示即時匯率；僅在離線或手動展開覆寫時才顯示手動輸入欄位 | ✓ |
| 完全移除批次手動改價與手動匯率表單 | 全面精簡介面，僅在離線時於右側抽屜保留最簡化的單檔改價作為退路 | |
| 保留既有手動表單但一律改為次要折疊區 | 無論在線或離線都維持可展開批次改價與手動匯率 | |

**User's choice:** 在線時收合手動輸入，改以一鍵更新與連線狀態取代 (Recommended)
**Notes:** 保留離線與手動覆寫退路，同時讓在線操作時的 DESK 與 VAULT 畫面精簡。

---

## 介面簡化：新增標的與右側抽屜

| Option | Description | Selected |
|--------|-------------|----------|
| 啟用代碼自動解析並精簡表單 | 在線新增標的時只需輸入代碼（如 2330、NVDA、7203.T），自動帶入市場、名稱與現價，只需填股數／均價／目標權重；右側抽屜的單檔手動改價同樣收合為「手動覆寫」折疊項 | ✓ |
| 僅自動帶入報價與匯率 | 新增標的維持原本手動選擇市場與填寫名稱（不串接 `/api/portfolio/resolve`） | |
| 將新增標的搬至 DESK 頂部快速新增列 | 進一步把新增標的也搬到 DESK 頂部快速新增列，VAULT 僅保留現金與 JSON 備份管理 | |

**User's choice:** 啟用代碼自動解析並精簡表單 (Recommended)
**Notes:** 在線時串接 `/api/portfolio/resolve` 自動帶入市場、名稱與現價，離線時退回既有手動欄位。

---

## the agent's Discretion

- 本機精簡版 Python 報價服務的檔案路徑（例如 `scripts/quote_server.py`）、預設埠號、啟動方式（npm script / PowerShell 腳本）與前端可配置 endpoint 預設值。
- 10 分鐘自動更新在瀏覽器分頁切至背景（Visibility API）或離線重試時的節流策略，以及遇到上游 HTTP 429 速率限制時的狀態提示樣式。
- 連線狀態標籤與「一鍵更新」按鈕在 Cotton / Sumi 紙材與 1px 建築格線中的細部排版。

## Deferred Ideas

- 雙向帳本同步（`GET/POST /api/portfolio` 寫入外部 `portfolio_ledger.json`）— 延後以維持 Phase 6 的純瀏覽器 `localStorage` 帳本主權。
- 投資決策平台的 QuantGlass AI 預測串流、總經儀表板、自選股新聞與斐波那契目標價端點 — 超出 Phase 6 範圍。
