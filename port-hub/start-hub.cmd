@echo off
rem Starts Port Hub in the background (no window) if it is not running yet, then opens it in the browser.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "if (-not (Get-NetTCPConnection -State Listen -LocalPort 7777 -ErrorAction SilentlyContinue)) {" ^
  "  Start-Process node -ArgumentList 'server.mjs' -WorkingDirectory (Get-Location) -WindowStyle Hidden;" ^
  "  Start-Sleep -Milliseconds 900 };" ^
  "Start-Process 'http://localhost:7777'"
