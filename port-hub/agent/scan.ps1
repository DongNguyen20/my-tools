# Snapshot of processes + listening TCP ports, printed as one JSON object for server.mjs.
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8

$ports = @(Get-NetTCPConnection -State Listen | ForEach-Object {
  [pscustomobject]@{ port = [int]$_.LocalPort; addr = [string]$_.LocalAddress; pid = [int]$_.OwningProcess }
})

$procs = @(Get-CimInstance Win32_Process | ForEach-Object {
  $started = $null
  if ($_.CreationDate) { $started = $_.CreationDate.ToString('o') }
  [pscustomobject]@{
    pid     = [int]$_.ProcessId
    ppid    = [int]$_.ParentProcessId
    name    = [string]$_.Name
    cmd     = [string]$_.CommandLine
    exe     = [string]$_.ExecutablePath
    started = $started
    mem     = [int64]$_.WorkingSetSize
    # total CPU time used so far, in seconds (server.mjs turns the change between two scans into %)
    cpuTime = [double]([double]$_.KernelModeTime + [double]$_.UserModeTime) / 1e7
  }
})

[pscustomobject]@{ ports = $ports; procs = $procs } | ConvertTo-Json -Depth 3 -Compress
