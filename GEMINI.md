<!-- GSD:project-start source:PROJECT.md -->

## Project

**持倉羅盤 (Portfolio Compass)**

Portfolio Compass (持倉羅盤) is a free, open-source, local-first static web application built with React 18, TypeScript, and Vite 6. It lets individual investors consolidate multi-market holdings (`TW`, `TWO`, `US`, `JP`) and multi-currency cash reserves (`TWD`, `USD`, `JPY`), compare current vs. target allocation in TWD, track daily portfolio history, and compute whole-share rebalancing trades entirely in the browser.

**Core Value:** Give disciplined investors clear, emotion-free, local-first portfolio allocation visibility and actionable whole-share rebalancing guidance without ever uploading financial data to a server.

### Constraints

- **Privacy & Architecture**: 100% client-side `localStorage`; never introduce backend storage, remote telemetry, or third-party tracking cookies.
- **Domain Invariants**: Maintain `differenceTwd = currentValueTwd - targetAmountTwd` (positive = overallocated/sell, negative = underallocated/buy) and strict visual separation between P&L and rebalance actions.
- **Verification**: All changes must pass `npm.cmd test` (Vitest) and `npm.cmd run build` (`tsc && vite build`); on Windows PowerShell, invoke via `npm.cmd` or `cmd.exe /c npm`.
- **Deployment**: Must remain compatible with static GitHub Pages subpath hosting (`.github/workflows/pages.yml`, Node.js 22).

<!-- GSD:project-end -->

<!-- GSD:stack-start source:STACK.md -->

## Technology Stack

Technology stack not yet documented. Will populate after codebase mapping or first phase.
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.agents/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-fast` for a trivial task inline, with no subagents and no PLAN.md
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
