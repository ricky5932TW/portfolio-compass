# Phase 5: Swing-Trader UX and Decision-First Workflow - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-09
**Phase:** 05-swing-trader-ux-and-decision-first-workflow
**Areas discussed:** 進站首屏與導覽結構（Landing & Navigation）, 美學延續與資訊密度（Aesthetic & Density Balance）, 波段決策訊號與指標（Decision Signals & Metrics）, 操作與部位更新動線（Quick-Action & Trade Workflow）

---

## 1. 進站首屏與導覽結構（Landing & Navigation）

### Q1: 打開 Portfolio Compass 時，預設首屏應該是什麼？
| Option | Description | Selected |
|--------|-------------|----------|
| 直接進入決策主頁，WebGL 封面改為點左上品牌字才進入 | Recommended | |
| 首次進入顯示封面，回訪自動直達決策主頁（localStorage 記住） | | |
| 完全移除 WebGL 封面，全站聚焦波段決策與操作 | | |

**User's choice:** 還是封面優先，沒有要追高速高頻
**Notes:** 保留 `HeroCover` 為預設進站首屏，反映波段交易的從容節奏。

### Q2: 頂部導覽列與頁面架構希望如何組織？
| Option | Description | Selected |
|--------|-------------|----------|
| 3 頁結構：DESK（決策主頁＋持倉表）/ LEDGER（再平衡算式＋歷史快照）/ VAULT（現金、匯率、備份） | Recommended | ✓ |
| 維持現有 3 入口（HOLDINGS / REBALANCE / VAULT），但將 REBALANCE 升級為預設決策首頁 | | |
| 單頁波段工作台（主頁涵蓋總覽、再平衡與持倉），僅備份與設定放進 VAULT 彈窗或次頁 | | |

**User's choice:** 3 頁結構：DESK（決策主頁＋持倉表）/ LEDGER（再平衡算式＋歷史快照）/ VAULT（現金、匯率、備份）
**Notes:** —

### Q3: 點擊單一持倉標的時，詳情與編輯介面要如何呈現？
| Option | Description | Selected |
|--------|-------------|----------|
| 右側滑出抽屜（Drawer）— 不離開主列表，方便連續檢視與更新多檔標的 | Recommended | ✓ |
| 列內展開（Inline Expand）— 點擊標的列直接展開算式與快改欄位 | | |
| 維持獨立詳情頁（HoldingDetailView）— 保留完整版面與捲動視覺 | | |

**User's choice:** 右側滑出抽屜（Drawer）— 不離開主列表，方便連續檢視與更新多檔標的
**Notes:** —

### Q4: LOCAL（本機真實部位）與 DEMO（範例資料）的切換位置？
| Option | Description | Selected |
|--------|-------------|----------|
| 頂部導覽列常駐 LOCAL / DEMO 狀態切換鈕，一眼確認目前不是在看假資料 | Recommended | ✓ |
| 維持在 VAULT 內切換，僅在 DEMO 模式時於頂部顯示橫幅警示 | | |

**User's choice:** 頂部導覽列常駐 LOCAL / DEMO 狀態切換鈕，一眼確認目前不是在看假資料
**Notes:** —

---

## 2. 美學延續與資訊密度（Aesthetic & Density Balance）

### Q1: 內頁（DESK / LEDGER）的視覺語言與排版形式？
| Option | Description | Selected |
|--------|-------------|----------|
| 延續 Cotton / Sumi 雙紙材與 1px 建築格線，內頁改為高可讀性活版決策表 | Recommended | ✓ |
| 延續 Cotton / Sumi 雙紙材，並在 DESK 提供「決策表 / 畫冊卡片」切換鈕 | | |
| 改採高對比深色交易終端風格，取代棉紙／深墨紙系統 | | |

**User's choice:** 延續 Cotton / Sumi 雙紙材與 1px 建築格線，內頁改為高可讀性活版決策表
**Notes:** —

### Q2: 長虹霧面玻璃與 670ms 光學過場在決策流程中如何取捨？
| Option | Description | Selected |
|--------|-------------|----------|
| 保留 HeroCover 長虹玻璃與 670ms 光幕，內頁表格不加霧面遮罩以便直接判讀數據 | Recommended | ✓ |
| 保留 HeroCover，換頁光幕縮短至約 300ms，抽屜保留輕量長虹細節 | | |
| 完整保留 670ms 換頁光幕與抽屜頂部捲動清除長虹頁首，維持一貫儀式感 | | |

**User's choice:** 保留 HeroCover 長虹玻璃與 670ms 光幕，內頁表格不加霧面遮罩以便直接判讀數據
**Notes:** —

### Q3: 未實現損益的色彩語意要怎麼呈現？
| Option | Description | Selected |
|--------|-------------|----------|
| 支援台股（紅漲綠跌）／國際（綠漲紅跌）切換並持久化，且嚴格與再平衡色（藍買／琥珀賣）分離 | Recommended | ✓ |
| 固定台股慣例（紅漲綠跌），與再平衡動作色（藍買／琥珀賣）分離 | | |
| 維持活版克制美學：損益僅用正負號與低彩度墨色，只用動作徽章區分買／賣 | | |

**User's choice:** 支援台股（紅漲綠跌）／國際（綠漲紅跌）切換並持久化，且嚴格與再平衡色（藍買／琥珀賣）分離
**Notes:** —

### Q4: 行動裝置（360px–390px）上的持倉決策表呈現方式？
| Option | Description | Selected |
|--------|-------------|----------|
| 手機版轉為緊湊單欄決策列（2–3 行呈現核心動作、偏離與損益，免左右捲動） | Recommended | ✓ |
| 維持表格結構，欄位過寬時以水平捲動檢視 | | |

**User's choice:** 手機版轉為緊湊單欄決策列（2–3 行呈現核心動作、偏離與損益，免左右捲動）
**Notes:** —

---

## 3. 波段決策訊號與指標（Decision Signals & Metrics）

### Q1: DESK 頂部的決策摘要條要顯示哪些核心指標？
| Option | Description | Selected |
|--------|-------------|----------|
| 4 格 KPI：總資產（含總損益%）、待執行筆數與總偏離額、現金水位（實際 vs 目標%）、報價／匯率過期警示 | Recommended | ✓ |
| 3 格極簡 KPI：總資產、待執行動作筆數、現金水位 | | |
| 5 格完整 KPI：上述 4 格＋觸及目標／警戒價檔數 | | |

**User's choice:** 4 格 KPI：總資產（含總損益%）、待執行筆數與總偏離額、現金水位（實際 vs 目標%）、報價／匯率過期警示
**Notes:** —

### Q2: DESK 持倉決策表的預設排序與篩選機制？
| Option | Description | Selected |
|--------|-------------|----------|
| 預設「需執行動作優先 → 偏離金額降冪」，支援市場篩選（ALL/TW/US/JP）與「僅看需調整」開關 | Recommended | ✓ |
| 預設「市值／權重降冪」，支援點欄位標題自由切換排序 | | |
| 預設「未實現報酬率」排序，方便優先處理獲利了結或弱勢部位 | | |

**User's choice:** 預設「需執行動作優先 → 偏離金額降冪」，支援市場篩選（ALL/TW/US/JP）與「僅看需調整」開關
**Notes:** —

### Q3: 桌面版持倉決策表一列要直接露出哪些欄位？
| Option | Description | Selected |
|--------|-------------|----------|
| 完整決策 6 欄：標的｜現價／均價｜未實現損益%｜實際／目標權重｜整股動作（BUY/SELL 股數）｜距目標價% | Recommended | |
| 精簡 4 欄：標的｜市值與損益%｜實際／目標權重｜整股動作（均價與目標價放右側抽屜） | | ✓ |

**User's choice:** 精簡 4 欄：標的｜市值與損益%｜實際／目標權重｜整股動作（均價與目標價放右側抽屜）
**Notes:** —

### Q4: 波段交易專屬價位與策略紀錄（Schema 擴充）？
| Option | Description | Selected |
|--------|-------------|----------|
| 擴充選填「停損／警戒價（stopLossPrice）」與「一句波段理由（thesis）」；觸及目標或停損價時亮起提示徽章 | Recommended | |
| 僅擴充選填「停損／警戒價（stopLossPrice）」，觸及時在決策表顯示提醒徽章 | | |
| 維持既有資料結構，僅使用既有 targetPrice 與 targetPriceGapPct，不新增欄位 | | ✓ |

**User's choice:** 維持既有資料結構，僅使用既有 targetPrice 與 targetPriceGapPct，不新增欄位
**Notes:** —

---

## 4. 操作與部位更新動線（Quick-Action & Trade Workflow）

### Q1: 波段盤後要更新各檔手動報價時，最順手的方式是？
| Option | Description | Selected |
|--------|-------------|----------|
| 抽屜單檔快改＋DESK「批次更新報價」面板（盤後一次更新全部持倉現價與日期） | Recommended | ✓ |
| 僅於右側抽屜單檔改價，支援鍵盤上／下切換前後標的連續更新 | | |
| 在 DESK 列表點擊價格直接行內編輯（Inline Edit），不需打開抽屜 | | |

**User's choice:** 抽屜單檔快改＋DESK「批次更新報價」面板（盤後一次更新全部持倉現價與日期）
**Notes:** —

### Q2: 實際在券商下單成交後，希望如何在抽屜更新部位？
| Option | Description | Selected |
|--------|-------------|----------|
| 抽屜內提供「紀錄買／賣成交」模式（輸入成交股數與價格，自動重算總股數與加權均價，可選同步連動現金） | Recommended | ✓ |
| 抽屜內支援「一鍵預填再平衡建議股數」並讓使用者微調後確認寫入 | | |
| 維持直接覆寫最終股數與均價，不需要成交重算流程 | | |

**User's choice:** 抽屜內提供「紀錄買／賣成交」模式（輸入成交股數與價格，自動重算總股數與加權均價，可選同步連動現金）
**Notes:** —

### Q3: 手動報價或匯率超過 3 天未更新時，如何提醒？
| Option | Description | Selected |
|--------|-------------|----------|
| 超過 3 天的報價或匯率在 KPI 條與該列顯示低調過期標記，點擊直達更新入口 | Recommended | ✓ |
| 僅在 KPI 條統一提示過期筆數，不在各列上增加額外標籤 | | |

**User's choice:** 超過 3 天的報價或匯率在 KPI 條與該列顯示低調過期標記，點擊直達更新入口
**Notes:** —

### Q4: 在 DEMO 範例模式下，對操作與編輯的邊界偏好？
| Option | Description | Selected |
|--------|-------------|----------|
| Demo 模式可完整檢視決策表與抽屜，編輯動作維持唯讀並附一鍵切換至 LOCAL 引導 | Recommended | ✓ |
| Demo 模式允許在暫存記憶體中試玩改價與成交（不寫入 localStorage），重整後還原 | | |

**User's choice:** Demo 模式可完整檢視決策表與抽屜，編輯動作維持唯讀並附一鍵切換至 LOCAL 引導
**Notes:** —

---

## the agent's Discretion

- 4-cell KPI strip exact layout proportions
- Slide-over drawer width and easing curve
- Batch quote editor modal/panel presentation
- Keyboard shortcuts (e.g., `Escape` to close drawer)

## Deferred Ideas

- Optional `stopLossPrice` and `thesis` fields on `Instrument` (explicitly deferred to keep schema unchanged in Phase 5)
- High-frequency live streaming quotes or automated broker execution (out of scope per local-first static architecture)
