# Impulsax - automatic resume of Claude Code when quota is available again.
# Launched every hour by the Windows scheduled task "Impulsax-Reanudar" (see register-task.ps1).
# Compatible with Windows PowerShell 5.1.
#
# Guards (in order):
#   1. PROGRESS.md says "ESTADO_GLOBAL: COMPLETADO"  -> disable the task and exit.
#   2. Another headless run holds logs/resume.lock    -> exit.
#   3. Project files changed in the last N minutes    -> someone (human or agent) is working -> exit.
#   4. Otherwise run `claude -p` headless with the resume prompt. If quota is still exhausted the
#      CLI fails fast; the next hourly run will try again.

$ErrorActionPreference = 'Stop'
$ProjectDir = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$LogDir = Join-Path $ProjectDir 'logs'
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Force $LogDir | Out-Null }
$MainLog = Join-Path $LogDir 'resume.log'
$LockFile = Join-Path $LogDir 'resume.lock'
$ActivityWindowMinutes = 30
$TaskName = 'Impulsax-Reanudar'

function Write-ResumeLog([string]$msg) {
    $line = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg
    Add-Content -Path $MainLog -Value $line -Encoding UTF8
}

# --- 1. Completed? ---------------------------------------------------------
$progressFile = Join-Path $ProjectDir 'PROGRESS.md'
if (-not (Test-Path $progressFile)) { Write-ResumeLog 'PROGRESS.md not found; nothing to do.'; exit 0 }
$progress = Get-Content $progressFile -Raw -Encoding UTF8
if ($progress -match '(?m)^ESTADO_GLOBAL:\s*COMPLETADO') {
    Write-ResumeLog 'ESTADO_GLOBAL is COMPLETADO -> disabling scheduled task.'
    try { Disable-ScheduledTask -TaskName $TaskName -ErrorAction Stop | Out-Null } catch { Write-ResumeLog "Could not disable task: $_" }
    exit 0
}

# --- 2. Another headless run alive? ----------------------------------------
if (Test-Path $LockFile) {
    $lockPid = (Get-Content $LockFile -Raw).Trim()
    $alive = $false
    if ($lockPid -match '^\d+$') { $alive = [bool](Get-Process -Id ([int]$lockPid) -ErrorAction SilentlyContinue) }
    if ($alive) { Write-ResumeLog "Headless run already active (PID $lockPid); skipping."; exit 0 }
    Remove-Item $LockFile -Force
}

# --- 3. Recent activity in the project? ------------------------------------
$cutoff = (Get-Date).AddMinutes(-$ActivityWindowMinutes)
$excluded = @('\node_modules\', '\.git\', '\logs\', '\.astro\', '\dist\')
$recent = Get-ChildItem -Path $ProjectDir -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object {
        $p = $_.FullName
        ($_.LastWriteTime -gt $cutoff) -and -not ($excluded | Where-Object { $p.Contains($_) })
    } | Select-Object -First 1
if ($recent) {
    Write-ResumeLog ("Recent activity ({0}, {1:HH:mm}); a session is probably working. Skipping." -f $recent.FullName.Replace($ProjectDir, '.'), $recent.LastWriteTime)
    exit 0
}

# --- 4. Locate the Claude Code CLI -----------------------------------------
$claude = $null
$cmd = Get-Command claude -ErrorAction SilentlyContinue
if ($cmd) { $claude = $cmd.Source }
if (-not $claude) {
    $extRoot = Join-Path $env:USERPROFILE '.vscode\extensions'
    $ext = Get-ChildItem $extRoot -Directory -Filter 'anthropic.claude-code-*' -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending |
        Where-Object { Test-Path (Join-Path $_.FullName 'resources\native-binary\claude.exe') } |
        Select-Object -First 1
    if ($ext) { $claude = Join-Path $ext.FullName 'resources\native-binary\claude.exe' }
}
if (-not $claude) {
    $local = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
    if (Test-Path $local) { $claude = $local }
}
if (-not $claude) { Write-ResumeLog 'Claude CLI not found; aborting.'; exit 1 }

# --- 5. Run headless --------------------------------------------------------
# The prompt lives in a UTF-8 file and is fed through stdin: Windows PowerShell 5.1 reads BOM-less
# scripts as ANSI and mangles non-ASCII text, and stdin avoids command-line quoting problems.
$promptFile = Join-Path $PSScriptRoot 'resume-prompt.md'
if (-not (Test-Path $promptFile)) { Write-ResumeLog 'resume-prompt.md not found; aborting.'; exit 1 }

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$runLog = Join-Path $LogDir "resume-$stamp.jsonl"
Write-ResumeLog "Starting headless run -> $runLog (CLI: $claude)"

Push-Location $ProjectDir
try {
    $proc = Start-Process -FilePath $claude -ArgumentList @(
        '-p',
        '--model', 'claude-opus-5-5',
        '--effort', 'xhigh',
        '--permission-mode', 'auto',
        '--output-format', 'stream-json',
        '--verbose',
        '-n', "`"Impulsax auto-resume $stamp`""
    ) -WorkingDirectory $ProjectDir -RedirectStandardInput $promptFile -RedirectStandardOutput $runLog -RedirectStandardError "$runLog.err" -NoNewWindow -PassThru
    Set-Content -Path $LockFile -Value $proc.Id -Encoding ASCII
    $proc.WaitForExit()
    $code = $proc.ExitCode
    $tail = ''
    if (Test-Path "$runLog.err") { $tail = (Get-Content "$runLog.err" -Tail 5 -ErrorAction SilentlyContinue) -join ' | ' }
    $quota = (Select-String -Path $runLog, "$runLog.err" -Pattern 'usage limit|rate limit|quota|limit reached|resets at' -SimpleMatch:$false -Quiet -ErrorAction SilentlyContinue)
    if ($quota) { Write-ResumeLog "Run ended (exit $code) - looks like quota/usage limit; will retry next hour. $tail" }
    else { Write-ResumeLog "Run ended (exit $code). $tail" }
}
catch {
    Write-ResumeLog "Run failed: $_"
}
finally {
    Pop-Location
    if (Test-Path $LockFile) { Remove-Item $LockFile -Force -ErrorAction SilentlyContinue }
}
