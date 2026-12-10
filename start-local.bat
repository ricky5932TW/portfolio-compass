@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies...
  call npm.cmd install
  if errorlevel 1 (
    pause
    exit /b %errorlevel%
  )
)
set "PY_CMD="
where python >nul 2>&1 && set "PY_CMD=python"
if not defined PY_CMD where py >nul 2>&1 && set "PY_CMD=py"
if defined PY_CMD (
  curl -sf --connect-timeout 1 http://127.0.0.1:4173/api/health >nul 2>&1
  if errorlevel 1 (
    echo Starting Portfolio Compass quote server at http://127.0.0.1:4173/ ...
    start "" /b %PY_CMD% scripts\quote_server.py
    timeout /t 2 /nobreak >nul
  ) else (
    echo Portfolio Compass quote server already running at http://127.0.0.1:4173/
  )
) else (
  echo [WARN] Python not found; starting frontend without local quote server.
)
echo Starting Portfolio Compass local dev server at http://127.0.0.1:5173/ ...
call npm.cmd run dev -- --port 5173 --open
endlocal
