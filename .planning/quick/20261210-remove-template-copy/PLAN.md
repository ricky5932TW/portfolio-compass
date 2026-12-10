---
quick_id: 20261210-remove-template-copy
slug: remove-template-copy
date: 2026-12-10
status: complete
---

# Quick Task: Remove Leftover Template Copy

## Objective

Remove leftover editorial/monograph template wording (`400GSM COTTON`, `220-RIB WARPED GLASS`, `滑動撥開霧面長虹玻璃`, `INVARIANT` / `diff = current − target`, `COLOPHON`, `Optical Monograph`, `畫冊秩序`) across UI components, WebGL cover poster, and page title, replacing them with clean product-appropriate copy for Portfolio Compass.

## Tasks

1. Update `src/components/HeroCover.tsx` caption and footer micro-copy.
2. Update `src/components/RebalanceView.tsx` sidebar `INVARIANT` block to `REBALANCE RULE` with Traditional Chinese explanation.
3. Clean up remaining monograph/editorial template wording in `src/components/VaultView.tsx`, `src/components/DeskView.tsx`, `src/lib/webglFlutedGlass.ts`, and `index.html`.
4. Verify with `npm.cmd test` and `npm.cmd run build`.
