---
status: complete
phase: 07-readme
source: [07-VERIFICATION.md]
started: 2026-12-10T15:55:23+08:00
updated: 2026-12-10T07:55:55.856Z
---

## Current Test

[testing complete]

## Tests

### 1. Brand SVGs — Cotton palette, dimensions, static-only safety
expected: `social-card.svg` 1200x630 Cotton card and `favicon.svg` 64x64 geometric compass, zero legacy Deep-Sea-Blue/Mint literals, zero script/foreignObject/handlers/external refs.
result: pass
evidence: Fresh source read + Python scan — all palette literals present, legacy counts 0, `bad=[] ev=[] non_ns=[]` on all 4 SVG files.

### 2. Vite dist emission + index.html metadata
expected: After `npm.cmd run build`, `dist/social-card.svg` and `dist/favicon.svg` byte-identical to root/`public/` copies; `og:image`, icon, `theme-color #ece8df` consistent.
result: pass
evidence: Fresh build exit 0 (44 modules); SHA-256 triple-equality `33970274...` (social-card) and `b2aaee6c...` (favicon) across root, `public/`, `dist/`.

### 3. Desktop screenshot — Demo DESK 1440x900
expected: Current Cotton UI in Demo mode, `MODE // DEMO (READ-ONLY)` banner, seed holdings 2330/0050/AAPL/7203, no real LOCAL data.
result: pass
evidence: IHDR 1440x900, 62,962B, SHA `067aa7de6a2f...` (!= stale); visually re-inspected in this session.

### 4. Mobile screenshot — Demo DESK 390x844
expected: Same Demo/Cotton evidence at mobile viewport.
result: pass
evidence: IHDR 390x844, 43,403B, SHA `15e1120f52df...` (!= stale); visually re-inspected (banner + seeds visible, no LOCAL data).

### 5. Hero screenshot — live WebGL HeroCover (quick 261210-lvr supersession)
expected: `artifacts/ui-hero.png` 1440x900 live WebGL fluted-glass capture in Demo mode as README top banner; `social-card.svg` preserved for OG.
result: pass
evidence: IHDR 1440x900, 828,442B, SHA `c34bd01c41da...`; visually re-inspected (fluted ribs, chromatic refraction, `MODE // DEMO SAMPLE`, no holdings). README line 1 embeds hero; `./social-card.svg` in README == 0 as superseding quick plan requires.

### 6. README content, legacy removal, and link integrity
expected: Documents DESK/LEDGER/VAULT + PositionDrawer + TW/INTL decoupled colors + both quote modes; zero banned promo/stale literals; every `./` target resolves.
result: pass
evidence: Fresh scans — required literals `missing=[]`, banned literals `found=[]`, 8 unique `./` links `broken=[]`. Cross-checked `quoteApi.ts` (4173, 10-min), `quote_server.py` endpoints, `package.json`, `start-local.bat` (`start "" /b` inline). Minor non-blocking wording note (line 50 "背景") recorded in 07-VERIFICATION.md.

### 7. Promo preservation + regression gates
expected: All 6 promo files untouched; build/tests green; phase commits valid.
result: pass
evidence: Promo paths exist; Phase 7 + quick commits touch 0 promo paths (`git show --name-only`); promo git status == pre-phase baseline (` M scripts/promo_music.py` only). `npm.cmd test` 60/60, `python -m unittest tests.test_quote_server` 16/16, `verify.commits` 6/6 valid.

## Summary

total: 7
passed: 7
issues: 0
pending: 0
skipped: 0

## Gaps

None blocking. One supersession (social-card README banner → WebGL hero capture, quick `261210-lvr`) and one minor README wording observation documented in `07-VERIFICATION.md`.
