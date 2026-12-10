# Phase 7: 更新readme、縮圖以統合主視覺 - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-10
**Phase:** 07-readme
**Areas discussed:** 縮圖與品牌素材範圍, 縮圖主視覺配色基調, README 截圖與舊宣傳影片, README 功能與本機報價文件

---

## 縮圖與品牌素材範圍

| Option | Description | Selected |
|--------|-------------|----------|
| 全部統合：social-card.svg + favicon.svg + 桌面/手機實機截圖 | 一次把社群分享卡、瀏覽器分頁圖示與 README 產品圖都對齊 Cotton & Sumi 主視覺 | ✓ |
| 只更新 social-card.svg + favicon.svg，README 改放 social-card.svg 當封面即可 | 不另外截圖，維持零二進位圖檔負擔 | |
| 同時輸出 social-card.png（1200×630）取代或並存 SVG | 提升不吃 SVG 的社群縮圖相容性，並一併更新 favicon.svg 與實機截圖 | |

**User's choice:** 全部統合：social-card.svg + favicon.svg + 桌面/手機實機截圖
**Notes:** All three asset groups unified under Cotton & Sumi visual language.

---

## 縮圖主視覺配色基調

| Option | Description | Selected |
|--------|-------------|----------|
| Cotton 淺紙為主調（#ece8df + #141413 + #b83218 + 1px 建築格線） | 與 index.html 預設 theme-color (#ece8df) 及進站首屏 Cotton 風格完全一致 | ✓ |
| Sumi 深墨為主調（#0c0d0f + #efece6 + #df5b38 + 1px 細線） | 在深色社群動態牆或 GitHub Dark Mode 更有沉穩建築感 | |
| Cotton × Sumi 左右雙紙材對比分割 | 左側 Cotton 品牌標題與指標、右側 Sumi 決策表／羅盤視覺 | |

### Favicon 風格

| Option | Description | Selected |
|--------|-------------|----------|
| 極簡幾何羅盤＋建築格線（Cotton 或 Sumi 紙面 + 朱紅指針） | 64×64 與 16×16 縮小時都銳利清晰，符合 ATELIER KŌ 活版美學 | ✓ |
| 朱紅印章「羅」／「PC」字標 | 類似日式落款印章，辨識度極高 | |
| 由你決定 | 依最終選定的縮圖主視覺自動延伸設計 | |

**User's choice:** Cotton 淺紙為主調 + 極簡幾何羅盤＋建築格線 favicon
**Notes:** Matches `index.html` `#ece8df` theme-color and ATELIER KŌ paper-stock visual identity.

---

## README 截圖與舊宣傳影片

### 截圖呈現

| Option | Description | Selected |
|--------|-------------|----------|
| 實機擷取 Demo 模式下的新介面（桌面＋手機），並於 README 頂部加入 social-card.svg 作為主視覺橫幅 | 讓 README 一打開就呈現統一的 Cotton & Sumi 視覺 | ✓ |
| 僅實機擷取 DESK 決策表桌面＋手機截圖 | 聚焦實際操作介面，頂部不放 social-card.svg | |
| 再加截一張 Sumi 深色模式或右側抽屜截圖 | 完整呈現雙紙材與波段操作流程 | |

### 舊版宣傳動畫處理

| Option | Description | Selected |
|--------|-------------|----------|
| 從 README 移除舊深海藍宣傳動畫連結與長篇製作教學（保留 repo 檔案不刪） | 讓 README 視覺與敘事完全聚焦現行 Cotton & Sumi 版本 | ✓ |
| 降級收納在 README 最底部 `<details>` 折疊區並標註舊版存檔 | 保留歷史紀錄但不干擾主視覺 | |
| 維持原本 README 的宣傳動畫區塊不動 | 只更新其他文字與靜態圖 | |

**User's choice:** 頂部 social-card.svg 橫幅 + Demo 桌面／手機實機截圖 + 移除 README 內舊宣傳動畫區塊（保留檔案）
**Notes:** Fixes broken `artifacts/ui-desktop.png` and `artifacts/ui-mobile.png` links while eliminating deep-sea-blue visual mismatch.

---

## README 功能與本機報價文件

| Option | Description | Selected |
|--------|-------------|----------|
| 完整重寫為現行版本規格 | 條列 DESK/LEDGER/VAULT、右側抽屜成交紀錄、TW/INTL 切換，並區分 GitHub Pages 純靜態離線模式與本機一鍵啟動自動報價（start-local.bat / quote_server.py） | ✓ |
| 保留原本 README 章節骨架，僅局部修訂過時段落 | 最小幅度改動 | |
| 中英雙語摘要 | 頂部英文摘要 + 完整繁體中文主文 | |

**User's choice:** 完整重寫為現行版本規格
**Notes:** Replaces outdated v1.0 limitations with accurate Phase 1/5/6 documentation.

---

## the agent's Discretion

- Exact composition, typography, and tagline micro-copy of `social-card.svg` within the Cotton + 1px architectural grid + `#b83218` accent system.
- Screenshot capture tool/viewport selection and framing (`DESK` / `HeroCover`) for `artifacts/ui-desktop.png` and `artifacts/ui-mobile.png`.
- Exact `README.md` heading hierarchy and table layout.

## Deferred Ideas

- Re-rendering `promo.mp4` / `public/promo/` in Cotton & Sumi style.
- Generating raster `social-card.png` fallback alongside `social-card.svg`.
