# Port Hub agent installer for Windows. Run in PowerShell:
#   irm https://my-tools-omega-sand.vercel.app/port-hub/install.ps1 | iex
# Installs into %LOCALAPPDATA%\PortHub, registers the porthub:// link (the page's "Bat hub" button), starts the agent.
# Nothing runs at Windows startup. Run again to update. Uninstall: .../port-hub/uninstall.ps1 the same way.
$ErrorActionPreference = 'Stop'
$site = if ($env:PORTHUB_SITE) { $env:PORTHUB_SITE } else { 'https://my-tools-omega-sand.vercel.app/port-hub' }
$dir = Join-Path $env:LOCALAPPDATA 'PortHub'

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) {
  Write-Host 'Port Hub can Node.js 18+ (chua co). Tai ban LTS o https://nodejs.org roi chay lai lenh nay.' -ForegroundColor Yellow
  return
}
$major = [int]((& $node -v) -replace '^v(\d+).*', '$1')
if ($major -lt 18) { Write-Host "Node.js $(& $node -v) qua cu, can 18+." -ForegroundColor Yellow; return }

# an older agent may be running: stop it so the new files are used
try { Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:7777/api/shutdown' -Headers @{ 'x-hub' = '1' } -TimeoutSec 2 | Out-Null; Start-Sleep -Milliseconds 400 } catch {}

New-Item -ItemType Directory -Force $dir | Out-Null
foreach ($f in 'server.mjs', 'model.mjs', 'scan.ps1', 'scan-posix.mjs', 'apps.example.json') {
  Invoke-WebRequest -UseBasicParsing -Uri "$site/agent/$f" -OutFile (Join-Path $dir $f)
}

# hidden launcher (no console window); the porthub:// link runs it, never passing the URL on
$vbs = @"
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = "$dir"
sh.Run """$node"" ""$dir\server.mjs""", 0, False
"@
Set-Content -Path (Join-Path $dir 'start-hidden.vbs') -Value $vbs -Encoding Unicode

$key = 'HKCU:\Software\Classes\porthub'
New-Item -Path "$key\shell\open\command" -Force | Out-Null
Set-ItemProperty -Path $key -Name '(default)' -Value 'URL:Port Hub'
Set-ItemProperty -Path $key -Name 'URL Protocol' -Value ''
Set-ItemProperty -Path "$key\shell\open\command" -Name '(default)' -Value "wscript.exe `"$dir\start-hidden.vbs`""

Start-Process -FilePath 'wscript.exe' -ArgumentList "`"$dir\start-hidden.vbs`""
Write-Host "Da cai Port Hub vao $dir" -ForegroundColor Green
Write-Host 'Lan sau chi can mo trang Port Hub va bam "Bat hub".'
if (-not $env:PORTHUB_NO_OPEN) { Start-Process "$site/" }
