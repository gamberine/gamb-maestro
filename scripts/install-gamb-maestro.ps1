param(
  [string]$PackageRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path,
  [string]$TargetCodexHome = $(if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE ".codex" }),
  [string]$StateRoot = (Join-Path $env:USERPROFILE ".gamb-maestro"),
  [switch]$SkipVsix,
  [string[]]$EditorPath = @(),
  [string[]]$EditorId = @(),
  [switch]$Interactive
)

$ErrorActionPreference = "Stop"
$skillsSource = Join-Path $PackageRoot "gamb-skills"
$registryPath = Join-Path $skillsSource "registry.json"
if (!(Test-Path -LiteralPath $registryPath)) { throw "Registry nao encontrado: $registryPath" }
$registry = Get-Content -LiteralPath $registryPath -Raw | ConvertFrom-Json
$version = [string]$registry.version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw "Versao invalida no registry: $version" }
$destination = Join-Path $TargetCodexHome "skills"
# Validate every source and destination before changing the profile.
foreach ($skill in $registry.skills) {
  $folder = if ($skill.PSObject.Properties['path']) { [string]$skill.path } else { [string]$skill.name }
  if ([string]$skill.name -notmatch '^gamb-[a-z0-9-]+$' -or $folder -notmatch '^\.?gamb-[a-z0-9-]+$') { throw 'Nome de skill invalido.' }
  if (!(Test-Path -LiteralPath (Join-Path $skillsSource "$folder/SKILL.md"))) { throw "Skill ausente: $folder" }
}
Import-Module (Join-Path $PSScriptRoot 'GambMaestro.Update.psm1') -Force
Import-Module (Join-Path $PSScriptRoot 'GambMaestro.Editors.psm1') -Force
$editors = @()
$vsix = $null
if (!$SkipVsix) {
  $vsix = Join-Path $PackageRoot "gamb-maestro-vscode-$version.vsix"
  if (!(Test-Path -LiteralPath $vsix -PathType Leaf)) { throw 'VSIX indisponivel. Use -SkipVsix para instalar somente skills.' }
  $editors = @(Select-GambEditors -Inventory @(Get-GambEditorInventory -EditorPath $EditorPath) -EditorId $EditorId -EditorPath $EditorPath -Interactive:$Interactive)
  Assert-GambEditorTargets $editors
  Assert-GambEditorsClosed $editors
  Assert-GambEditorVersions $editors $version
}
$stateFile = Join-Path $StateRoot 'install.json'
$priorState = if (Test-Path -LiteralPath $stateFile) { Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json } else { [pscustomobject]@{} }
if ($priorState.PSObject.Properties['version'] -and [version]$priorState.version -gt [version]$version) { throw 'Rebaixamento bloqueado. Use rollback explicito.' }
$backupRoot = Join-Path $StateRoot "backups/$((Get-Date).ToString('yyyyMMddHHmmssfff'))"
$entries = @(Backup-GambPath -Target $stateFile -BackupRoot $backupRoot -Name 'state/install.json')
$installed = @()
try {
$editorIndex = 0
foreach ($editor in $editors) {
  $editorIndex++
  $targetIndex = 0
  foreach ($target in @(Get-GambEditorBackupTargets $editor $version)) {
    $targetIndex++
    $entries += Backup-GambPath -Target $target -BackupRoot $backupRoot -Name "vsix/$editorIndex/$targetIndex"
  }
}
New-Item -ItemType Directory -Force -Path $destination | Out-Null
foreach ($skill in $registry.skills) {
  $folder = if ($skill.PSObject.Properties['path']) { [string]$skill.path } else { [string]$skill.name }
  $source = Join-Path $skillsSource $folder
  $target = Join-Path $destination $skill.name
  if (![IO.Path]::GetFullPath($target).StartsWith([IO.Path]::GetFullPath($destination) + [IO.Path]::DirectorySeparatorChar)) { throw 'Destino fora do perfil.' }
  $entries += Backup-GambPath -Target $target -BackupRoot $backupRoot -Name "skills/$($skill.name)"
  if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
  Copy-Item -LiteralPath $source -Destination $target -Recurse -Force
  $installed += $skill.name
}
$vsixInstalled = $false
foreach ($editor in $editors) {
  Install-GambEditorVsix $editor $vsix $version
  $vsixInstalled = $true
}
$stateDir = $StateRoot
New-Item -ItemType Directory -Force -Path $stateDir | Out-Null
foreach ($managed in @('check-update.ps1','update.ps1','GambMaestro.Update.psm1','GambMaestro.Editors.psm1')) {
  $entries += Backup-GambPath -Target (Join-Path $StateRoot $managed) -BackupRoot $backupRoot -Name "state/$managed"
}
$checker = Join-Path $PackageRoot "scripts\check-gamb-maestro-update.ps1"
if (Test-Path -LiteralPath $checker) { Copy-Item -LiteralPath $checker -Destination (Join-Path $stateDir "check-update.ps1") -Force }
$updater = Join-Path $PackageRoot "scripts\update-gamb-maestro.ps1"
$module = Join-Path $PackageRoot "scripts\GambMaestro.Update.psm1"
if (Test-Path -LiteralPath $updater) { Copy-Item -LiteralPath $updater -Destination (Join-Path $stateDir "update.ps1") -Force }
if (Test-Path -LiteralPath $module) { Copy-Item -LiteralPath $module -Destination (Join-Path $stateDir "GambMaestro.Update.psm1") -Force }
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'GambMaestro.Editors.psm1') -Destination (Join-Path $stateDir 'GambMaestro.Editors.psm1') -Force
if ($editors.Count) { $priorState | Add-Member -NotePropertyName editors -NotePropertyValue @($editors | Select-Object Id,Name,Path,Version,Profiles,Extensions) -Force }
$values = [ordered]@{ecosystem='gamb-maestro';version=$version;components=[ordered]@{windows=$version;skills=$version;vsix=$(if ($vsixInstalled) { $version } elseif ($priorState.PSObject.Properties['components'] -and $priorState.components.PSObject.Properties['vsix']) { $priorState.components.vsix } else { 'not-installed' })};installedAt=(Get-Date).ToString('o');releasePage='https://github.com/gamberine/gamb-maestro/releases';codexHome=$TargetCodexHome;skills=$installed;vsixInstalled=$vsixInstalled}
foreach ($key in $values.Keys) { $priorState | Add-Member -NotePropertyName $key -NotePropertyValue $values[$key] -Force }
Save-GambJsonAtomic -Path $stateFile -Value $priorState
Save-GambJsonAtomic -Path (Join-Path $backupRoot 'rollback.json') -Value ([ordered]@{entries=$entries})
} catch {
  Save-GambJsonAtomic -Path (Join-Path $backupRoot 'rollback.json') -Value ([ordered]@{entries=$entries})
  Restore-GambBackup -BackupRoot $backupRoot
  throw
}
Write-Host "[GAMB-MAESTRO] Instalacao $version concluida. Skills: $($installed.Count). VSIX: $vsixInstalled"
