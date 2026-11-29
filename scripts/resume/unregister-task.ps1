# Removes the Windows scheduled task "Impulsax-Reanudar".
$TaskName = 'Impulsax-Reanudar'
if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
    "Tarea '$TaskName' eliminada."
} else {
    "La tarea '$TaskName' no existe."
}
