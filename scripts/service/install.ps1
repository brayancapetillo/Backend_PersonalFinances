<#
.SYNOPSIS
  Starts the application with Windows, even before anybody signs in.
.DESCRIPTION
  Registers a task of Windows that runs the published version. Every few minutes
  Windows checks that it is still running, and starts it if it is not.
  It needs a terminal opened as administrator.
.PARAMETER Remove
  Stops the application and removes the task. What was published stays.
#>
param([switch] $Remove)

$ErrorActionPreference = 'Stop'

$name = 'PersonalFinances'
$serviceHome = if ($env:SERVICE_HOME) { $env:SERVICE_HOME } else { Join-Path $env:LOCALAPPDATA $name }
$script = Join-Path $serviceHome 'service' 'run.mjs'
$checkEvery = New-TimeSpan -Minutes 5

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$isAdministrator = ([Security.Principal.WindowsPrincipal] $identity).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdministrator) {
  Write-Host 'Abre PowerShell como administrador y vuelve a intentarlo.' -ForegroundColor Red
  exit 1
}

# Whatever is still running after stopping the task is found by its folder
function Stop-Application {
  Stop-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
  Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains($serviceHome) } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}

if ($Remove) {
  Stop-Application
  Unregister-ScheduledTask -TaskName $name -Confirm:$false -ErrorAction SilentlyContinue
  Write-Host "Listo: la aplicación ya no arranca con Windows. Las versiones siguen en $serviceHome"
  exit 0
}

if (-not (Test-Path $script)) {
  Write-Host 'Primero publica una versión: npm run service:publish' -ForegroundColor Red
  exit 1
}

$node = (Get-Command node -CommandType Application | Select-Object -First 1).Source
$action = New-ScheduledTaskAction -Execute $node -Argument "`"$script`"" -WorkingDirectory $serviceHome
$triggers = @(
  New-ScheduledTaskTrigger -AtStartup
  New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval $checkEvery
)
# Runs as this user without keeping the password, and without administrator rights
$principal = New-ScheduledTaskPrincipal -UserId $identity.Name -LogonType S4U -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable

Stop-Application
Register-ScheduledTask -TaskName $name -Action $action -Trigger $triggers -Principal $principal -Settings $settings `
  -Description 'Mantiene encendida la aplicación de finanzas personales.' -Force | Out-Null
Start-ScheduledTask -TaskName $name

$databases = Get-Service -Name 'MSSQLSERVER', 'MSSQL$*' -ErrorAction SilentlyContinue | Where-Object { $_.StartType -ne 'Automatic' }
foreach ($database in $databases) {
  Write-Host "Aviso: $($database.Name) no inicia solo con Windows. Para cambiarlo: Set-Service '$($database.Name)' -StartupType Automatic" -ForegroundColor Yellow
}

Write-Host "Listo: la aplicación arranca con Windows. Registros en $(Join-Path $serviceHome 'logs')" -ForegroundColor Green
