# Port Hub agent uninstaller for Windows:
#   irm https://my-tools-omega-sand.vercel.app/port-hub/uninstall.ps1 | iex
# Stops the agent, removes the porthub:// link and %LOCALAPPDATA%\PortHub (saved apps included). Apps it started keep running.
try { Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:7777/api/shutdown' -Headers @{ 'x-hub' = '1' } -TimeoutSec 2 | Out-Null; Start-Sleep -Milliseconds 400 } catch {}
Remove-Item -Path 'HKCU:\Software\Classes\porthub' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path (Join-Path $env:LOCALAPPDATA 'PortHub') -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'Da go Port Hub.' -ForegroundColor Green
