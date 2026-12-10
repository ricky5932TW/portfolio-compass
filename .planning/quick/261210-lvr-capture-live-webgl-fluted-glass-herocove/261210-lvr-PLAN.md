---
phase: quick-261210-lvr
plan: 01
quick_id: 261210-lvr
slug: capture-live-webgl-fluted-glass-herocove
description: Capture live WebGL fluted-glass HeroCover as README hero image
date: 2026-12-10
type: execute
wave: 1
depends_on: []
files_modified:
  - artifacts/ui-hero.png
  - README.md
autonomous: true
requirements:
  - QUICK-HERO-01
  - QUICK-HERO-02
must_haves:
  truths:
    - "`artifacts/ui-hero.png` exists as a 1440x900 PNG capturing the live Cotton-theme `HeroCover` on the cover route (`#view-cover.active`) in Demo mode (`#btn-mode` displays `DEMO`, poster displays `MODE // DEMO SAMPLE`, zero LOCAL holdings)."
    - "WebGL rendering on `#hero-gl` is verified active during capture (`getContext('webgl') !== null` and `getContext('2d') === null`), and `artifacts/ui-hero.png` visually shows the fluted-glass vertical ribs, chromatic refraction halo, frost veil, clear optical lens revealing `PORTFOLIO COMPASS` and `ALLOCATION DISCIPLINE`, `ENTER HOLDINGS INDEX →` CTA, and `↻ 呼吸光流 BREATH` footer."
    - "`README.md` opens with `./artifacts/ui-hero.png` as the top hero banner image instead of `./social-card.svg`, while `social-card.svg`, `public/social-card.svg` (used by `index.html` `og:image`), `artifacts/ui-desktop.png`, `artifacts/ui-mobile.png`, and all promo files remain intact."
    - "Every relative `./` link and image target in `README.md` resolves to an existing repo file, and both `npm.cmd run build` and `npm.cmd test` pass."
  artifacts:
    - path: "artifacts/ui-hero.png"
      provides: "1440x900 live WebGL fluted-glass HeroCover capture in Demo mode"
    - path: "README.md"
      provides: "Updated top hero banner pointing to ./artifacts/ui-hero.png"
  key_links:
    - from: "README.md"
      to: "artifacts/ui-hero.png"
      via: "Top-of-file hero image embed replacing the flat SVG banner"
    - from: "index.html"
      to: "public/social-card.svg"
      via: "Preserved og:image metadata reference left untouched"
---

<objective>
Capture a live 1440x900 WebGL fluted-glass screenshot of `HeroCover` in Demo mode as `artifacts/ui-hero.png`, visually verify the shader refraction and optical lens effect, and feature it as the top hero banner in `README.md`.

Purpose: Showcase the signature WebGL fluted-glass cover shader (ribs, chromatic refraction, frost veil, and clear optical lens) directly at the top of `README.md` instead of the flat SVG social card, while keeping `social-card.svg` intact for Open Graph metadata.
Output: `artifacts/ui-hero.png` (1440x900 PNG) and updated `README.md`.
</objective>

<execution_context>
@.planning/quick/261210-lvr-capture-live-webgl-fluted-glass-herocove/261210-lvr-PLAN.md
</execution_context>

<context>
@README.md
@index.html
@src/App.tsx
@src/components/HeroCover.tsx
@src/components/TopNav.tsx
@src/lib/webglFlutedGlass.ts
@package.json
</context>

<tasks>

<task type="auto">
  <name>Task 1: Capture Live WebGL Fluted-Glass HeroCover in Demo Mode</name>
  <files>
    - artifacts/ui-hero.png
  </files>
  <read_first>
    - src/components/HeroCover.tsx
    - src/lib/webglFlutedGlass.ts
    - src/App.tsx
    - src/components/TopNav.tsx
    - src/styles.css
  </read_first>
  <action>
    Capture a 1440x900 PNG of the live Cotton-paper `HeroCover` in Demo mode with active WebGL fluted-glass rendering saved to `artifacts/ui-hero.png` (do not install Playwright/Puppeteer or add npm packages).

    1. Build the current app (`npm.cmd run build`) and start the preview server in the background pinned to port `4174` (`npm.cmd run preview -- --port 4174 --strictPort`). Wait until `http://127.0.0.1:4174/` responds HTTP 200.
    2. Launch the installed Microsoft Edge binary (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`) in headless CDP mode against a fresh temporary `--user-data-dir` in the system temp directory (so `localStorage` is empty, paper stock defaults to Cotton, and no real LOCAL holdings exist), with `--headless=new --remote-debugging-port=9226 --no-sandbox --enable-webgl --ignore-gpu-blocklist`. Drive CDP via a throwaway Node WebSocket script in the system temp directory. If `document.getElementById('hero-gl')?.getContext('webgl')` evaluates to `null` (which would trigger `render2DFallback()` in `src/lib/webglFlutedGlass.ts`), relaunch Edge with SwiftShader WebGL flags (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`) and re-verify `getContext('webgl') !== null` and `getContext('2d') === null` plus a non-empty `gl.getParameter(gl.RENDERER)` string. Never accept a 2D fallback capture.
    3. Set viewport via `Emulation.setDeviceMetricsOverride` to `width: 1440, height: 900, deviceScaleFactor: 1, mobile: false`, navigate to `http://127.0.0.1:4174/`, and wait ~1500ms for mount and canvas initialization.
    4. Stay on the cover route (`#view-cover.active`; do NOT click `[data-route="desk"]`). Click `#btn-mode` once to switch from `LOCAL` to `DEMO`, confirm `#btn-mode` text is `DEMO` and `#view-cover` remains active, then wait ~2600ms so the transient `MODE // DEMO (READ-ONLY)` toast (`2400ms` timeout in `src/App.tsx`) clears cleanly.
    5. Trigger a fresh mid-breath / pointer-trail contact opening so both the fluted-glass texture and the clear optical lens are clearly balanced: click `#btn-breath` (`↻ 呼吸光流 BREATH`) and wait ~1000–1300ms (around `breathPhase` 0.35–0.45 in `src/lib/webglFlutedGlass.ts`) — or dispatch `Input.dispatchMouseEvent` (`mouseMoved`) across the center toward `(580, 430)` and wait ~250ms — so the optical lens cleanly reveals `PORTFOLIO COMPASS`, `ALLOCATION DISCIPLINE`, and `MODE // DEMO` (`MODE // DEMO SAMPLE`), while the surrounding glass displays unmistakable vertical fluted-glass ribs, chromatic refraction halo, and frost veil, and the `ENTER HOLDINGS INDEX →` CTA (`#btn-enter-works`) and `↻ 呼吸光流 BREATH` footer (`#btn-breath`) remain crisp and unobstructed.
    6. Capture via `Page.captureScreenshot({ format: 'png' })` and save to `artifacts/ui-hero.png`. Inspect `artifacts/ui-hero.png` visually using `read_file` to verify the WebGL fluted-glass ribs, chromatic refraction, frost veil, optical lens clarity on `PORTFOLIO COMPASS` / `ALLOCATION DISCIPLINE` / `MODE // DEMO`, `DEMO` mode indicator, CTA, footer, and absence of any LOCAL holdings. Re-tune capture timing or pointer coordinates and re-capture if the lens covers too much of the ribs or looks flat.
    7. Terminate the Edge process, remove the temp profile/script, and stop the background preview server.
  </action>
  <acceptance_criteria>
    - `artifacts/ui-hero.png` exists (`Test-Path artifacts/ui-hero.png` is True; [HEAD=absent EXPECT==present]), has PNG IHDR dimensions `1440x900`, and file size > 50000 bytes.
    - CDP check during capture confirms `canvas#hero-gl` used a real `WebGLRenderingContext` (`getContext('webgl') !== null` and `getContext('2d') === null`), not `render2DFallback()`.
    - Visual inspection of `artifacts/ui-hero.png` via `read_file` confirms Cotton paper background, visible fluted-glass ribs, chromatic refraction, frost veil, clear optical lens showing `PORTFOLIO COMPASS`, `ALLOCATION DISCIPLINE`, and `MODE // DEMO`, `#btn-mode` showing `DEMO`, `ENTER HOLDINGS INDEX →` CTA, `↻ 呼吸光流 BREATH` footer, and zero LOCAL data.
  </acceptance_criteria>
  <verify>
    <automated>python -c "import struct,pathlib,sys; p=pathlib.Path('artifacts/ui-hero.png'); b=p.read_bytes() if p.exists() else b''; w,h=(struct.unpack('>II',b[16:24]) if len(b)>24 else (0,0)); ok=p.exists() and (w,h)==(1440,900) and len(b)>50000; print(str(p),w,h,len(b),'OK' if ok else 'BAD'); sys.exit(0 if ok else 1)"</automated>
  </verify>
  <done>`artifacts/ui-hero.png` is captured at 1440x900 from the live WebGL `HeroCover` in Demo mode and visually verified via `read_file`.</done>
</task>

<task type="auto">
  <name>Task 2: Feature Live Hero Capture in README and Run Build + Tests</name>
  <files>
    - README.md
  </files>
  <read_first>
    - README.md
    - index.html
    - artifacts/ui-hero.png
  </read_first>
  <action>
    Update line 1 of `README.md` so the top hero banner embeds `./artifacts/ui-hero.png` instead of the flat line-1 SVG banner target (keep the rest of `README.md`, including `./artifacts/ui-desktop.png`, `./artifacts/ui-mobile.png`, and all feature/mode prose intact).

    Do NOT modify or delete `social-card.svg`, `public/social-card.svg` (which `index.html` continues to reference for `og:image`), `artifacts/ui-desktop.png`, `artifacts/ui-mobile.png`, or any promo files under `public/promo/`, `scripts/promo_*.py`, or `artifacts/promo*`.

    After updating `README.md`, verify that every relative `./` link and image target in `README.md` resolves to an existing file on disk, and run `npm.cmd run build` and `npm.cmd test`.
  </action>
  <acceptance_criteria>
    - `README.md` line 1 embeds `./artifacts/ui-hero.png` (`[HEAD=0 EXPECT==1]`) and `README.md` has zero occurrences of `./social-card.svg` (`[HEAD=1 EXPECT==0]`).
    - `README.md` still embeds `./artifacts/ui-desktop.png` and `./artifacts/ui-mobile.png`, and every relative `./` link/image path in `README.md` resolves on disk.
    - `social-card.svg`, `public/social-card.svg`, `index.html` (`og:image`), `artifacts/ui-desktop.png`, `artifacts/ui-mobile.png`, and promo files remain intact.
    - `npm.cmd run build` and `npm.cmd test` both exit 0.
  </acceptance_criteria>
  <verify>
    <automated>$t = Get-Content README.md -Raw -Encoding UTF8; $firstLine = ($t -split "\r?\n")[0]; $hasHero = $firstLine.Contains('./artifacts/ui-hero.png'); $noSvgBanner = -not $t.Contains('./social-card.svg'); $keepAssets = (Test-Path 'social-card.svg') -and (Test-Path 'public/social-card.svg') -and (Test-Path 'artifacts/ui-desktop.png') -and (Test-Path 'artifacts/ui-mobile.png'); $links = [regex]::Matches($t, '\((\./[^)]+)\)') | ForEach-Object { $_.Groups[1].Value.Split('#')[0] } | Sort-Object -Unique; $missing = @($links | Where-Object { -not (Test-Path $_) }); if (-not ($hasHero -and $noSvgBanner -and $keepAssets -and $missing.Count -eq 0)) { Write-Error "README_CHECK_FAILED hero=$hasHero noSvg=$noSvgBanner assets=$keepAssets missing=$($missing -join ',')"; exit 1 }; npm.cmd run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm.cmd test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; 'VERIFY_OK'</automated>
  </verify>
  <done>`README.md` displays `./artifacts/ui-hero.png` as the top hero banner, all relative links and preserved brand assets check out, and `npm.cmd run build` + `npm.cmd test` pass.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Browser localStorage -> Demo seed | Headless capture must use an isolated temporary browser profile and `#btn-mode` Demo seed so no local portfolio data can leak into the committed PNG |
| README relative links -> repository assets | Relative `./` image and file links in `README.md` must resolve to tracked files without external tracking or remote embeds |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-quick-01 | Information Disclosure | `artifacts/ui-hero.png` | high | mitigate | Launch Edge headless with a fresh disposable `--user-data-dir`, toggle `#btn-mode` to `DEMO`, and visually verify `MODE // DEMO` and absence of LOCAL holdings via `read_file` |
| T-quick-02 | Tampering | `social-card.svg`, `public/social-card.svg`, `artifacts/ui-*.png` | low | mitigate | Restrict edits strictly to `artifacts/ui-hero.png` and line 1 of `README.md`; verify `social-card.svg`, `public/social-card.svg`, `ui-desktop.png`, and `ui-mobile.png` remain intact |
| T-quick-SC | Tampering | npm/pip/cargo installs | high | accept | Zero new packages installed; capture uses pre-installed Microsoft Edge headless CDP and existing Node runtime |
</threat_model>

<verification>
1. `artifacts/ui-hero.png` is a valid 1440x900 PNG (> 50 KB) captured with active WebGL (`getContext('webgl') !== null`, `getContext('2d') === null`) on the cover route in Demo mode and visually verified via `read_file`.
2. `README.md` line 1 embeds `./artifacts/ui-hero.png`, zero `./social-card.svg` references remain in `README.md`, all `./` links resolve, and `social-card.svg`, `public/social-card.svg`, `artifacts/ui-desktop.png`, `artifacts/ui-mobile.png`, and promo files are preserved.
3. `npm.cmd run build` and `npm.cmd test` pass with exit code 0.
</verification>

<success_criteria>
- `artifacts/ui-hero.png` (1440x900) unmistakably showcases the live WebGL fluted-glass `HeroCover` effect in Demo mode with no LOCAL data.
- `README.md` features `./artifacts/ui-hero.png` as the top hero banner and passes link resolution, `npm.cmd run build`, and `npm.cmd test`.
</success_criteria>

<output>
Create `.planning/quick/261210-lvr-capture-live-webgl-fluted-glass-herocove/261210-lvr-SUMMARY.md` when done.
</output>
