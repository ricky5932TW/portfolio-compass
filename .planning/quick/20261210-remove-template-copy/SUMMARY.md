---
quick_id: 20261210-remove-template-copy
slug: remove-template-copy
date: 2026-12-10
status: complete
---

# Quick Task Summary: Remove Leftover Template Copy

## Changes Made

- `src/components/HeroCover.tsx`: Removed `滑動撥開霧面長虹玻璃 ·` and replaced `400GSM COTTON · 220-RIB WARPED GLASS · SCROLL TO ENTER` with `LOCAL-FIRST · MULTI-MARKET · SCROLL TO ENTER`.
- `src/components/RebalanceView.tsx`: Replaced sidebar `INVARIANT` / `diff = current − target (positive = SELL, negative = BUY)` with `REBALANCE RULE` / `差額 = 現值 − 目標（正數賣出、負數買進）`.
- `src/components/VaultView.tsx`: Replaced `COLOPHON & VAULT` with `LOCAL VAULT`, `PRIVACY INVARIANT` with `PRIVACY`, and removed `靜謐頁` / `前四個閱覽視圖的純粹畫冊秩序` editorial template wording.
- `src/components/DeskView.tsx`: Replaced `檢視完整畫冊秩序` with `預覽完整介面`.
- `src/lib/webglFlutedGlass.ts`: Replaced `LOCAL-FIRST MONOGRAPH  //  TAIPEI` with `LOCAL-FIRST PORTFOLIO  //  TAIPEI`.
- `index.html`: Removed `— Optical Monograph` suffix from `<title>`.

## Verification

- `npm.cmd test` — PASS
- `npm.cmd run build` — PASS
