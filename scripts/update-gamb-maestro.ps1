[CmdletBinding()]
param(
  [ValidateSet('vsix','skills','windows')][string[]]$Component = @('vsix','skills','windows'),
  [string]$StateFile = (Join-Path $env:USERPROFILE '.gamb-maestro\install.json'),
  [string]$ChannelUrl = 'https://github.com/gamberine/gamb-maestro/releases/latest/download/channel-stable.json',
  [string]$ChannelFile,
  # Legacy argument accepted for compatibility; discovery never executes arbitrary commands.
  [string]$CodeCommand,
  [string[]]$EditorId = @(),
  [string[]]$EditorPath = @(),
  [switch]$Interactive,
  [switch]$Approve,
  [switch]$RollbackLatest
)

$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'GambMaestro.Update.psm1') -Force
Import-Module (Join-Path $PSScriptRoot 'GambMaestro.Editors.psm1') -Force

if (!(Test-Path -LiteralPath $StateFile)) { throw "Instalacao nao encontrada: $StateFile" }
$stateDir = Split-Path -Parent $StateFile
$backupBase = Join-Path $stateDir 'backups'

if ($RollbackLatest) {
  if (!$Approve) { throw 'Rollback exige confirmacao explicita com -Approve.' }
  $latest = Get-ChildItem -LiteralPath $backupBase -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1
  if (!$latest) { throw 'Nenhum backup local disponivel para rollback.' }
  Restore-GambBackup -BackupRoot $latest.FullName
  Write-Host "[GAMB-MAESTRO] Rollback restaurado de $($latest.FullName)."
  exit 0
}

if (!$Approve) { throw 'Nenhum download ou instalacao foi feito. Confirme explicitamente com -Approve.' }
$channel = if ($ChannelFile) { Get-Content -LiteralPath $ChannelFile -Raw | ConvertFrom-Json } else { Invoke-RestMethod -Uri $ChannelUrl -TimeoutSec 30 }
if ($channel.PSObject.Properties['publication_status'] -and [string]$channel.publication_status -ne 'published') { throw 'Canal ainda nao publicado. Atualizacao bloqueada.' }
if ([string]$channel.update_policy -ne 'notify-before-install') { throw 'Politica de atualizacao do canal nao e compativel.' }
if (-not $channel.manifest.url) { throw 'Canal sem URL do manifesto SHA-256.' }

$state = Get-Content -LiteralPath $StateFile -Raw | ConvertFrom-Json
if (-not $state.PSObject.Properties['components']) { $state | Add-Member -NotePropertyName components -NotePropertyValue ([pscustomobject]@{}) }
if ([version]$channel.version -lt [version]$state.version) { throw 'Rebaixamento bloqueado. Use -RollbackLatest.' }
$editors = @()
if ($Component -contains 'vsix') {
  # Discover again at update time; never blindly trust paths persisted in state.
  if ($CodeCommand) {
    $mappedId = switch ($CodeCommand) {
      'code' {'stable'}; 'code.cmd' {'stable'}; 'code-insiders' {'insiders'}; 'code-insiders.cmd' {'insiders'}
      'antigravity-ide' {'antigravity'}; 'antigravity-ide.cmd' {'antigravity'}
      default { throw 'Comando de editor legado nao reconhecido. Use -EditorId ou -EditorPath.' }
    }
    if (!$EditorId.Count) { $EditorId = @($mappedId) }
  }
  # Stored paths are only candidates (e.g. a portable editor outside PATH);
  # every candidate must pass fresh executable/product/CLI and version discovery.
  $knownPaths = @()
  if ($state.PSObject.Properties['editors']) {
    $knownPaths = @($state.editors | ForEach-Object {
      if ($_.PSObject.Properties['Path'] -and $_.PSObject.Properties['Id'] -and $_.Id -in @('stable','insiders','antigravity','antigravity-alt')) {
        $candidate = [string]$_.Path
        if ($candidate -and [IO.Path]::IsPathRooted($candidate)) { $candidate }
      }
    } | Select-Object -Unique)
  }
  $inventory = @(Get-GambEditorInventory -EditorPath (@($EditorPath) + $knownPaths))
  if (!$EditorId.Count -and !$Interactive -and $state.PSObject.Properties['editors']) {
    $savedIds = @($state.editors | ForEach-Object { if ($_.PSObject.Properties['Id']) { [string]$_.Id } } | Where-Object { $_ } | Select-Object -Unique)
    if ($savedIds.Count) {
      $EditorId = @($inventory | Where-Object { $_.Compatible -and $savedIds -contains $_.Id } | ForEach-Object Id | Select-Object -Unique)
      if (!$EditorId.Count) { throw 'Nenhum editor anteriormente selecionado foi localizado. Informe -EditorPath, -EditorId ou -Interactive.' }
    }
  }
  $editors = @(Select-GambEditors -Inventory $inventory -EditorId $EditorId -EditorPath $EditorPath -Interactive:$Interactive)
  Assert-GambEditorTargets $editors
  Assert-GambEditorsClosed $editors
  Assert-GambEditorVersions $editors ([string]$channel.components.vsix.version)
}
$temporary = Join-Path ([IO.Path]::GetTempPath()) "gamb-maestro-update-$([Guid]::NewGuid().ToString('N'))"
$backupRoot = Join-Path $backupBase (Get-Date -Format 'yyyyMMddHHmmssfff')
New-Item -ItemType Directory -Force -Path $temporary,$backupRoot | Out-Null
$rollbackEntries = @(Backup-GambPath -Target $StateFile -BackupRoot $backupRoot -Name 'state\install.json')

try {
  $manifestPath = Join-Path $temporary ([string]$channel.manifest.artifact)
  Copy-GambReleaseFile -Source ([string]$channel.manifest.url) -Destination $manifestPath
  $shaManifest = Read-GambSha256Manifest -Path $manifestPath

  foreach ($name in $Component) {
    $definition = $channel.components.$name
    if (-not $definition -or -not $definition.url -or -not $definition.artifact -or -not $definition.version) { throw "Componente invalido no canal: $name" }
    $artifactPath = Join-Path $temporary ([string]$definition.artifact)
    Copy-GambReleaseFile -Source ([string]$definition.url) -Destination $artifactPath
    $verifiedHash = Assert-GambArtifactHash -Path $artifactPath -Manifest $shaManifest

    if ($name -eq 'skills') {
      $expanded = Join-Path $temporary 'skills-expanded'
      Expand-Archive -LiteralPath $artifactPath -DestinationPath $expanded -Force
      $registryPath = Join-Path $expanded 'registry.json'
      if (!(Test-Path -LiteralPath $registryPath)) { throw 'registry.json ausente no pacote de skills.' }
      $registry = Get-Content -LiteralPath $registryPath -Raw | ConvertFrom-Json
      $codexHome = if ($state.codexHome) { [string]$state.codexHome } elseif ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
      $skillsTarget = Join-Path $codexHome 'skills'
      foreach ($skill in $registry.skills) {
        if ([string]$skill.name -notmatch '^gamb-[a-z0-9-]+$') { throw 'Nome de skill invalido no pacote.' }
        $source = Join-Path $expanded ([string]$skill.name)
        if (!(Test-Path -LiteralPath $source)) { throw "Skill ausente no pacote: $($skill.name)" }
        $target = Join-Path $skillsTarget ([string]$skill.name)
        $entry = Backup-GambPath -Target $target -BackupRoot $backupRoot -Name (Join-Path 'skills' ([string]$skill.name))
        $rollbackEntries += $entry
        if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
        New-Item -ItemType Directory -Force -Path $skillsTarget | Out-Null
        Copy-Item -LiteralPath $source -Destination $target -Recurse -Force
      }
    }
    elseif ($name -eq 'vsix') {
      $editorIndex = 0
      foreach ($editor in $editors) {
        $editorIndex++
        $targetIndex = 0
        foreach ($target in @(Get-GambEditorBackupTargets $editor ([string]$definition.version))) {
          $targetIndex++
          $rollbackEntries += Backup-GambPath -Target $target -BackupRoot $backupRoot -Name "vsix/$editorIndex/$targetIndex"
        }
      }
      foreach ($editor in $editors) {
        Install-GambEditorVsix $editor $artifactPath ([string]$definition.version)
      }
      $state | Add-Member -NotePropertyName editors -NotePropertyValue @($editors | Select-Object Id,Name,Path,Version,Profiles,Extensions) -Force
    }
    elseif ($name -eq 'windows') {
      $runtimeTarget = Join-Path $stateDir 'runtime'
      $entry = Backup-GambPath -Target $runtimeTarget -BackupRoot $backupRoot -Name 'windows\runtime'
      $rollbackEntries += $entry
      $expanded = Join-Path $temporary 'windows-expanded'
      Expand-Archive -LiteralPath $artifactPath -DestinationPath $expanded -Force
      if (Test-Path -LiteralPath $runtimeTarget) { Remove-Item -LiteralPath $runtimeTarget -Recurse -Force }
      New-Item -ItemType Directory -Force -Path $runtimeTarget | Out-Null
      foreach ($item in @('scripts','distribution','INSTALL.md','README.md','SECURITY.md')) {
        $source = Join-Path $expanded $item
        if (Test-Path -LiteralPath $source) { Copy-Item -LiteralPath $source -Destination $runtimeTarget -Recurse -Force }
      }
      foreach ($managed in @('check-update.ps1','update.ps1','GambMaestro.Update.psm1','GambMaestro.Editors.psm1')) {
        $rollbackEntries += Backup-GambPath -Target (Join-Path $stateDir $managed) -BackupRoot $backupRoot -Name "state/$managed"
      }
      Copy-Item -LiteralPath (Join-Path $runtimeTarget 'scripts\check-gamb-maestro-update.ps1') -Destination (Join-Path $stateDir 'check-update.ps1') -Force
      Copy-Item -LiteralPath (Join-Path $runtimeTarget 'scripts\update-gamb-maestro.ps1') -Destination (Join-Path $stateDir 'update.ps1') -Force
      Copy-Item -LiteralPath (Join-Path $runtimeTarget 'scripts\GambMaestro.Update.psm1') -Destination (Join-Path $stateDir 'GambMaestro.Update.psm1') -Force
      Copy-Item -LiteralPath (Join-Path $runtimeTarget 'scripts\GambMaestro.Editors.psm1') -Destination (Join-Path $stateDir 'GambMaestro.Editors.psm1') -Force
    }

    $state.components | Add-Member -NotePropertyName $name -NotePropertyValue ([string]$definition.version) -Force
    $state | Add-Member -NotePropertyName version -NotePropertyValue ([string]$channel.version) -Force
    $state | Add-Member -NotePropertyName updatedAt -NotePropertyValue ((Get-Date).ToString('o')) -Force
    $state | Add-Member -NotePropertyName lastVerifiedSha256 -NotePropertyValue $verifiedHash -Force
    Save-GambJsonAtomic -Path $StateFile -Value $state
    Write-Host "[GAMB-MAESTRO] Componente $name atualizado para $($definition.version)."
  }
  Save-GambJsonAtomic -Path (Join-Path $backupRoot 'rollback.json') -Value ([ordered]@{createdAt=(Get-Date).ToString('o');entries=$rollbackEntries})
}
catch {
  if ($rollbackEntries.Count -gt 0) {
    Save-GambJsonAtomic -Path (Join-Path $backupRoot 'rollback.json') -Value ([ordered]@{createdAt=(Get-Date).ToString('o');entries=$rollbackEntries})
    Restore-GambBackup -BackupRoot $backupRoot
  }
  throw
}
finally {
  if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary -Recurse -Force }
}
