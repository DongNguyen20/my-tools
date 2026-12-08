@echo off
rem Stops the Port Hub server itself (apps it started keep running).
powershell -NoProfile -Command ^
  "$c = Get-NetTCPConnection -State Listen -LocalPort 7777 -ErrorAction SilentlyContinue | Select-Object -First 1;" ^
  "if ($c) { Stop-Process -Id $c.OwningProcess -Force; 'Port Hub stopped.' } else { 'Port Hub is not running.' }"
