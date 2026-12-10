---
status: testing
phase: 06-simplify-ui-backend-via-investment-platform
source: [06-VERIFICATION.md]
started: 2026-12-10T14:36:01+08:00
updated: 2026-12-10T14:36:01+08:00
---

## Current Test

number: 1
name: D-06/idempotency — second in-flight refresh issues no duplicate fetch
expected: |
  Rapid double-clicking 一鍵更新 while a refresh is in flight returns false without a second fetch (no duplicate request or toast).
awaiting: user response

## Tests

### 1. D-06/idempotency — second in-flight refresh issues no duplicate fetch
expected: Rapid double-click 一鍵更新 during refresh → no second fetch/request/toast (refreshingRef guard).
result: [pending]

### 2. D-06/concurrency — async completion after DEMO switch is discarded
expected: Start a refresh, switch to DEMO before it returns → DEMO data unchanged (modeRef recheck before setRealSnapshot).
result: [pending]

### 3. D-07/idempotency backstop — repeated 一鍵更新 clicks while refreshing
expected: Repeated 一鍵更新 clicks while isRefreshingQuotes is true issue no duplicate fetch (disabled button plus hook in-flight guard).
result: [pending]

### 4. D-07/concurrency backstop — stale DATA FRESHNESS click during refresh
expected: Clicking stale DATA FRESHNESS while a refresh is in flight starts no second concurrent fetch.
result: [pending]

### 5. D-08/idempotency backstop — repeated 恢復即時匯率 activation
expected: Repeated 恢復即時匯率 activation is idempotent — manualFx stays null and live FX remains effective with no state corruption.
result: [pending]

### 6. D-09/concurrency backstop — editing symbol during in-flight resolve
expected: Editing the symbol while a resolve request is in flight clears any stale resolvedInfo preview (resolvingSymbol disable plus clear-on-edit), so no stale preview is submittable.
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0
blocked: 0

## Gaps
