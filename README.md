![持倉羅盤｜Portfolio Compass — WebGL 長虹玻璃封面](./artifacts/ui-hero.png)

# 持倉羅盤 | Portfolio Compass

**看懂配置，讓每一步更有方向。**

免費、開源、本機優先的個人投資組合配置與再平衡工具。整合台股（`TW` / `TWO`）、美股（`US`）、日股（`JP`）與三幣別現金儲備（`TWD` / `USD` / `JPY`），統一折算為新台幣比較實際與目標配置，將配置差距換算為整股買賣試算。

介面採用 **Cotton 淺紙（`#ece8df`）** 與 **Sumi 墨黑（`#0c0d0f`）** 雙紙材切換、1px 建築格線、`tabular-nums` 等寬數字層級，並以全螢幕 WebGL 長虹玻璃（Fluted Glass）進站封面與 670ms 光幕轉場呈現從容、不追逐高頻盯盤的波段決策節奏。

[立即試用線上版（GitHub Pages）](https://ricky5932tw.github.io/portfolio-compass/) · [隱私與資料說明](./privacy.html)

## 實機畫面（Demo 模式）

![持倉羅盤桌面版 DESK 決策畫面](./artifacts/ui-desktop.png)

![持倉羅盤手機版 DESK 決策畫面](./artifacts/ui-mobile.png)

## 產品架構與核心功能

- **DESK（決策主頁）**：頂部 4 格 KPI 摘要條一次顯示總資產與未實現總損益%、待執行再平衡筆數與總偏離額、現金實際／目標水位，以及報價／匯率新鮮度警示（超過 3 天標記 `STALE >3D`）；下方為精簡 4 欄持倉決策表（標的｜市值與未實現損益%｜實際與目標權重｜整股建議動作），預設依需動作優先與偏離台幣金額降冪排序，支援 `ALL` / `TW` / `US` / `JP` 市場篩選與 `ACTIONABLE ONLY` 切換。
- **LEDGER（再平衡帳本與歷史）**：依偏離目標的絕對台幣金額降冪展開每檔標的完整算式（`差額 = 現值 − 目標`，正數建議賣出、負數建議買進，依各市場最小交易單位向下取整），並以台北時間（`Asia/Taipei`）保存每日資產總額與配置快照。
- **VAULT（資金庫與設定）**：集中管理 `TWD` / `USD` / `JPY` 現金餘額與目標現金比例、`USD/TWD` 與 `JPY/TWD` 匯率設定、新增持倉，以及完整 `JSON` 備份匯出、驗證匯入與本機資料清除。
- **PositionDrawer（右側滑出抽屜）**：點擊任一持倉列不離開主表即可檢視平均成本、長期目標價與目標價空間；支援單檔快改現價、完整編輯與刪除，以及**紀錄買／賣成交**（自動重算加權平均成本、防呆禁止賣超，並可選擇同步加減對應幣別現金）。
- **損益色彩與動作色嚴格分離**：頂部導覽列支援切換 **TW（紅漲綠跌）** 與 **INTL（綠漲紅跌）** 未實現損益顯示並持久化至 `localStorage`；再平衡建議動作則獨立採用**藍色買進（BUY）**與**琥珀色賣出（SELL）**，避免與損益紅綠混淆。
- **LOCAL / DEMO 雙模式隔離**：常駐導覽列可一鍵切換至 `DEMO` 唯讀範例配置（`2330`、`0050`、`AAPL`、`7203`）體驗完整流程，與本機 `localStorage` 真實持倉完全隔離。

## 兩種使用模式

| 項目 | 1. GitHub Pages 純靜態離線模式 | 2. 本機選填自動報價模式 |
| --- | --- | --- |
| **運行架構** | 零後端純靜態網站，所有資料留存瀏覽器 `localStorage` | 本機執行無狀態 Python 報價服務（`scripts/quote_server.py`），帳本仍由瀏覽器 `localStorage` 獨佔管理 |
| **股價更新** | 抽屜單檔快改現價，或於 DESK 開啟 `BATCH QUOTES` 批次改價 | 進站自動連線 `127.0.0.1:4173` 抓取 `TW` / `TWO` / `US` / `JP` 行情；連線期間每 10 分鐘自動刷新並支援一鍵更新 |
| **匯率管理** | 於 VAULT 手動輸入 `USD/TWD`、`JPY/TWD` 與基準日（超過 3 天顯示過期警示） | 自動更新 `USD/TWD`、`JPY/TWD` 即時匯率（主路徑僅使用 Python 標準庫呼叫 Yahoo Finance v8，可選 `yfinance` 備援） |
| **新增標的** | 手動選擇市場並填寫標的代碼、名稱、股數與成本 | 啟用 `/api/portfolio/resolve` 代碼自動解析（如 `2330`、`NVDA`、`7203.T`），自動帶入市場、名稱與現價 |
| **離線退路** | 預設離線運作，完全不發送外部 API 請求 | 服務離線或遇速率限制（HTTP 429）時無縫退回本地最後快取與手動覆寫表單 |

## 快速開始

建議使用 **Node.js 22**（與專案 GitHub Actions 部署環境一致）。在 Windows PowerShell 請使用 `npm.cmd` 以避免執行原則阻擋 `npm.ps1`；macOS / Linux 可直接使用 `npm`。

### 方式 A：Windows 一鍵啟動（含本機自動報價）

於專案根目錄雙擊或執行 [`start-local.bat`](./start-local.bat)：

```powershell
.\start-local.bat
```

腳本會自動檢查依賴（缺少 `node_modules` 時自動安裝）、在背景啟動本機報價服務（`http://127.0.0.1:4173`），並開啟前端開發伺服器（`http://127.0.0.1:5173/`）。若電腦未安裝 Python，仍會正常啟動純靜態離線模式。

### 方式 B：跨平台手動啟動

```powershell
npm.cmd ci
```

1. **僅啟動純靜態離線模式**（手動報價與手動匯率）：

```powershell
npm.cmd run dev
```

2. **搭配本機自動報價服務**（需 Python 3，零額外 pip 套件即可運行；另開終端機執行）：

```powershell
npm.cmd run quote-server
npm.cmd run dev
```

| 指令 | 說明 |
| --- | --- |
| `npm.cmd run dev` | 啟動 Vite 開發伺服器（預設 `http://127.0.0.1:5173`） |
| `npm.cmd run quote-server` | 啟動本機 Python 報價與匯率服務（[`scripts/quote_server.py`](./scripts/quote_server.py)，預設 port `4173`） |
| `npm.cmd test` | 執行 Vitest 單元測試 |
| `npm.cmd run build` | 執行 TypeScript 型別檢查與 Vite 正式建置，輸出至 `dist/` |
| `npm.cmd run preview` | 預覽 `dist/` 建置結果（預設 `http://127.0.0.1:4173`） |

## 資料、隱私與使用邊界

- **完全本機儲存**：持倉、平均成本、股數、現金、報價快取、匯率覆寫與每日快照僅寫入目前瀏覽器與網站來源的 `localStorage`。無登入機制、無雲端資料庫、無追蹤分析 SDK；即便啟用本機報價服務，該服務亦為嚴格無狀態（stateless），不會將你的持倉寫入磁碟。
- **跨裝置備份**：更換瀏覽器、網域或連接埠即為不同的 `localStorage` 空間。請定期於 VAULT 匯出 `JSON` 備份；匯出檔**未加密**且包含完整部位與快照紀錄，請妥善保存。匯入單檔上限為 5 MB，需通過結構驗證並確認覆寫。
- **每日快照規則**：台北日期每日快照僅在 `LOCAL` 模式、頁面開啟且該次估值資料完整（無缺漏報價或外幣匯率）時自動記錄；同一天以最新快照更新，不會自動回填歷史行情，資產變化亦可能包含入金、出金或手動編修。
- **試算免責聲明**：整股買賣建議與距目標價空間僅供紀律配置試算參考，並非券商可執行委託或個人化投資建議。實際下單前請自行核對市場交易單位、可用現金、匯率及手續費。詳見[隱私與資料說明](./privacy.html)。

## 部署

線上展示版透過 GitHub Actions（[`pages.yml`](./.github/workflows/pages.yml)）自動於推送 `main` 時執行 `npm.cmd test` 與 `npm.cmd run build`（Node.js 22），並將純靜態 `dist/` 發布至 GitHub Pages（`https://ricky5932tw.github.io/portfolio-compass/`）。

若需部署至其他靜態主機（Vercel、Cloudflare Pages 等），執行建置指令 `npm.cmd run build` 並發布 `dist/` 目錄即可。

## License

[MIT](./LICENSE)
