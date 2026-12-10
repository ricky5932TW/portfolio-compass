---
quick_id: 261210-kjg
slug: hide-quote-server-console-window-in-star
description: hide quote server console window in start-local.bat
date: 2026-12-10
status: complete
commit: 379810f
files_modified:
  - start-local.bat
---

# Quick Task 261210-kjg Summary

**Switched `start-local.bat` from `start /min` to `start "" /b` so `scripts/quote_server.py` runs inline in the existing console without popping up a separate terminal window.**

## Task Commits

1. **Task 1: Run quote server inline in background in start-local.bat** - `379810f` (fix)

## Files Modified
- `start-local.bat` - Replaced `start "Portfolio Compass Quote Server" /min %PY_CMD% scripts\quote_server.py` with `start "" /b %PY_CMD% scripts\quote_server.py`

## Verification
- Confirmed `start-local.bat` uses `start "" /b %PY_CMD% scripts\quote_server.py` and no longer launches a separate minimized console window.
