---
quick_id: 261210-kjg
slug: hide-quote-server-console-window-in-star
description: hide quote server console window in start-local.bat
date: 2026-12-10
files_modified:
  - start-local.bat
---

<objective>
Prevent `start-local.bat` from opening a separate console window for `scripts/quote_server.py` by starting the quote server in the background within the existing console (`start "" /b`).
</objective>

<tasks>

<task type="auto">
  <name>Task 1: Run quote server inline in background in start-local.bat</name>
  <files>
    - start-local.bat
  </files>
  <action>
    In `start-local.bat`, replace `start "Portfolio Compass Quote Server" /min %PY_CMD% scripts\quote_server.py` with `start "" /b %PY_CMD% scripts\quote_server.py` so the quote service runs in the same console window without spawning a separate terminal window.
  </action>
  <verify>
    Confirm `start-local.bat` uses `start "" /b %PY_CMD% scripts\quote_server.py` and no longer uses `/min`.
  </verify>
  <done>`start-local.bat` starts `scripts\quote_server.py` without popping up a separate console window.</done>
</task>

</tasks>
