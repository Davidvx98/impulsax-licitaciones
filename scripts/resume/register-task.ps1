# Registers (or re-registers) the Windows scheduled task "Impulsax-Reanudar".
# It runs resume-claude.ps1 every hour for 30 days and at logon, only while the user is logged on.
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\resume\register-task.ps1
# Remove: powershell -ExecutionPolicy Bypass -File scripts\resume\unregister-task.ps1

$ErrorActionPreference = 'Stop'
$TaskName = 'Impulsax-Reanudar'
$script = (Resolve-Path (Join-Path $PSScriptRoot 'resume-claude.ps1')).Path
$projectDir = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path

$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument ('-NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}"' -f $script) `
    -WorkingDirectory $projectDir

$hourly = New-ScheduledTaskTrigger -Once -At ((Get-Date).AddMinutes(60)) `
    -RepetitionInterval (New-TimeSpan -Hours 1) -RepetitionDuration (New-TimeSpan -Days 30)
$logon = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"

$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew `
    -ExecutionTimeLimit (New-TimeSpan -Hours 12) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries

$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger @($hourly, $logon) `
    -Settings $settings -Principal $principal `
    -Description 'Impulsax: reanuda Claude Code (headless) leyendo PROGRESS.md cuando vuelve a haber cuota. Se desactiva sola al llegar a ESTADO_GLOBAL: COMPLETADO.' `
    -Force | Out-Null

$info = Get-ScheduledTaskInfo -TaskName $TaskName
"Tarea '$TaskName' registrada. Proxima ejecucion: $($info.NextRunTime)"
