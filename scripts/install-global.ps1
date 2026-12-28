param(
  [string]$PackageRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
  [string]$IsolatedRoot,
  [string[]]$EditorPath = @(),
  [string[]]$EditorId = @(),
  [switch]$NonInteractive
)
$ErrorActionPreference = 'Stop'
$extensionId = 'gamberine.gamb-maestro-vscode'
$registry = Get-Content -LiteralPath (Join-Path $PackageRoot 'gamb-skills/registry.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$version = [string]$registry.version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Versao invalida.' }
$vsix = Join-Path $PackageRoot "gamb-maestro-vscode-$version.vsix"
if (!(Test-Path -LiteralPath $vsix)) { throw 'Pacote incompleto: VSIX ausente.' }
$profileRoot = if ($IsolatedRoot) { [IO.Path]::GetFullPath($IsolatedRoot) } else { $env:USERPROFILE }
$stateRoot = Join-Path $profileRoot '.gamb-maestro'
$skillRoots = @((Join-Path $profileRoot '.codex/skills'), (Join-Path $profileRoot '.gemini/config/skills'), (Join-Path $profileRoot '.agents/skills'), (Join-Path $profileRoot '.gemini/skills'))
$legacyRoots = @('.gemini/antigravity/skills','.gemini/antigravity-cli/skills') | ForEach-Object { Join-Path $profileRoot $_ }
if (!$IsolatedRoot -and $env:CODEX_HOME) { $skillRoots += Join-Path $env:CODEX_HOME 'skills' }
$skillRoots = @($skillRoots | Select-Object -Unique)
$managedNames = @($registry.skills | ForEach-Object { [string]$_.name })
foreach ($skill in $registry.skills) {
  $folder = if ($skill.PSObject.Properties['path']) { [string]$skill.path } else { [string]$skill.name }
  if ($skill.name -notmatch '^gamb-[a-z0-9-]+$' -or $folder -notmatch '^\.?gamb-[a-z0-9-]+$') { throw 'Origem de skill invalida.' }
  if (!(Test-Path -LiteralPath (Join-Path $PackageRoot "gamb-skills/$folder/SKILL.md"))) { throw "Skill ausente: $folder" }
}
$stateFile = Join-Path $stateRoot 'install.json'
$state = if (Test-Path -LiteralPath $stateFile) { Get-Content -LiteralPath $stateFile -Raw -Encoding UTF8 | ConvertFrom-Json } else { [pscustomobject]@{} }
if ($state.PSObject.Properties['version'] -and [version]$state.version -gt [version]$version) { throw 'Rebaixamento bloqueado.' }
if ($state.PSObject.Properties['skills']) { $managedNames += @($state.skills | Where-Object { $_ -match '^gamb-[a-z0-9-]+$' }) }
$managedNames = @($managedNames | Select-Object -Unique)
function Assert-Child([string]$Target, [string]$Root) {
  $absolute = [IO.Path]::GetFullPath($Target)
  $base = [IO.Path]::GetFullPath($Root).TrimEnd('\','/')
  if (!$absolute.StartsWith($base + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw "Destino fora da raiz permitida: $Target" }
  $cursor = $absolute
  while ($cursor.Length -ge $base.Length) {
    if ((Test-Path -LiteralPath $cursor) -and ((Get-Item -LiteralPath $cursor -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Link ou junction bloqueado: $cursor" }
    $cursor = Split-Path -Parent $cursor
    if (!$cursor) { break }
  }
}
function Is-ManagedSkill([string]$Name) {
  foreach ($known in $managedNames) {
    if ($Name -match ('^\.?' + [regex]::Escape($known) + '(?:(?:\.backup[-.]|[-.]REV[.-]?|[-.]v?\d+\.\d+\.)[A-Za-z0-9_.-]+)?$')) { return $true }
  }
  return $false
}

# Shared discovery; inventory and selection happen before any write.
Import-Module (Join-Path $PSScriptRoot 'GambMaestro.Editors.psm1') -Force
$inventory = @(Get-GambEditorInventory -ProfileRoot $profileRoot -IsolatedRoot $IsolatedRoot -EditorPath $EditorPath)
$editors = @(Select-GambEditors -Inventory $inventory -EditorId $EditorId -EditorPath $EditorPath -Interactive:(!$IsolatedRoot -and !$NonInteractive))
Assert-GambEditorTargets $editors
if (!$IsolatedRoot) { Assert-GambEditorsClosed $editors }
$removals = @()
foreach ($root in @($skillRoots) + @($legacyRoots)) {
  if (!(Test-Path -LiteralPath $root)) { continue }
  foreach ($directory in Get-ChildItem -LiteralPath $root -Directory -Force) {
    if (Is-ManagedSkill $directory.Name) { Assert-Child $directory.FullName $root; $removals += [pscustomobject]@{Path=$directory.FullName; Root=$root} }
  }
}
foreach ($root in $skillRoots) { foreach ($name in @($registry.skills.name)) { Assert-Child (Join-Path $root $name) $root } }
Assert-GambEditorVersions $editors $version

# Temporary, bounded transaction: discarded after success, restored after failure.
New-Item -ItemType Directory -Force -Path $stateRoot | Out-Null
$transaction = Join-Path $stateRoot "install-pending-$([Guid]::NewGuid().ToString('N'))"
Assert-Child $transaction $stateRoot
$lockPath = Join-Path $stateRoot 'install.lock'
Assert-Child $lockPath $stateRoot
$lock = [IO.File]::Open($lockPath, [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
New-Item -ItemType Directory -Path $transaction | Out-Null
$snapshots = @{}
$cleanupTransaction = $false
function Capture([string]$Target, [string]$Root) {
  Assert-Child $Target $Root
  if ($snapshots.ContainsKey($Target)) { return }
  $exists = Test-Path -LiteralPath $Target
  $copy = Join-Path $transaction ([Guid]::NewGuid().ToString('N'))
  if ($exists) { Copy-Item -LiteralPath $Target -Destination $copy -Recurse -Force }
  $snapshots[$Target] = @{Exists=$exists; Copy=$copy; Root=$Root}
}
try {
  Capture $stateFile $stateRoot
  $runtimeScripts = [ordered]@{
    'check-update.ps1'='check-gamb-maestro-update.ps1'; 'update.ps1'='update-gamb-maestro.ps1'
    'GambMaestro.Update.psm1'='GambMaestro.Update.psm1'; 'GambMaestro.Editors.psm1'='GambMaestro.Editors.psm1'
  }
  foreach ($scriptName in $runtimeScripts.Keys) { Capture (Join-Path $stateRoot $scriptName) $stateRoot }
  foreach ($removal in $removals) { Capture $removal.Path $removal.Root }
  foreach ($root in $skillRoots) { foreach ($name in @($registry.skills.name)) { Capture (Join-Path $root $name) $root } }
  foreach ($editor in $editors) {
    foreach ($target in @(Get-GambEditorBackupTargets $editor $version)) {
      $root = if ([IO.Path]::GetFullPath($target).StartsWith([IO.Path]::GetFullPath($editor.Extensions).TrimEnd('\','/') + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { $editor.Extensions } else { $editor.Data }
      Capture $target $root
    }
  }
  $snapshots | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $transaction 'rollback.json') -Encoding UTF8
  foreach ($removal in $removals) { Assert-Child $removal.Path $removal.Root; Remove-Item -LiteralPath $removal.Path -Recurse -Force }
  foreach ($root in $skillRoots) {
    New-Item -ItemType Directory -Force -Path $root | Out-Null
    foreach ($skill in $registry.skills) {
      $folder = if ($skill.PSObject.Properties['path']) { [string]$skill.path } else { [string]$skill.name }
      Copy-Item -LiteralPath (Join-Path $PackageRoot "gamb-skills/$folder") -Destination (Join-Path $root $skill.name) -Recurse -Force
    }
  }
  foreach ($editor in $editors) {
    Install-GambEditorVsix $editor $vsix $version
    $directories = @(Get-ChildItem -LiteralPath $editor.Extensions -Directory | Where-Object { $_.Name -match ('^' + [regex]::Escape($extensionId) + '-\d+\.\d+\.\d+(?:-[A-Za-z0-9-]+)?$') })
    foreach ($dir in $directories) {
      $manifest = Get-Content -LiteralPath (Join-Path $dir.FullName 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
      if ($manifest.publisher -ne 'gamberine' -or $manifest.name -ne 'gamb-maestro-vscode') { throw 'Identidade da extensao divergente.' }
      if ([string]$manifest.version -ne $version) { Assert-Child $dir.FullName $editor.Extensions; Remove-Item -LiteralPath $dir.FullName -Recurse -Force }
    }
  }
  foreach ($root in $skillRoots) {
    foreach ($skill in $registry.skills) {
      if (!(Test-Path -LiteralPath (Join-Path $root "$($skill.name)/SKILL.md"))) { throw "Skill nao confirmada: $($skill.name)" }
    }
  }
  foreach ($scriptName in $runtimeScripts.Keys) {
    $source = Join-Path $PSScriptRoot $runtimeScripts[$scriptName]
    if (!(Test-Path -LiteralPath $source -PathType Leaf)) { throw "Script de atualizacao ausente: $scriptName" }
    Copy-Item -LiteralPath $source -Destination (Join-Path $stateRoot $scriptName) -Force
  }
  $values = @{version=$version;ecosystem='gamb-maestro';installerRevision=3;skills=@($registry.skills.name);skillRoots=$skillRoots;editors=@($editors | Select-Object Id,Name,Path,Version,Profiles,Extensions);components=@{skills=$version;vsix=$version;windows=$version};codexHome=(Split-Path -Parent $skillRoots[0]);installedAt=(Get-Date).ToString('o')}
  foreach ($key in $values.Keys) { $state | Add-Member -NotePropertyName $key -NotePropertyValue $values[$key] -Force }
  $state | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $stateFile -Encoding UTF8
  $cleanupTransaction = $true
} catch {
  foreach ($target in $snapshots.Keys) {
    $snapshot = $snapshots[$target]; Assert-Child $target $snapshot.Root
    if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
    if ($snapshot.Exists) { New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null; Copy-Item -LiteralPath $snapshot.Copy -Destination $target -Recurse -Force }
  }
  $cleanupTransaction = $true
  throw
} finally {
  Assert-Child $transaction $stateRoot
  if ($cleanupTransaction) { Remove-Item -LiteralPath $transaction -Recurse -Force }
  else { Write-Warning "Recuperacao incompleta. Arquivos e rollback.json preservados em: $transaction" }
  $lock.Dispose()
  Remove-Item -LiteralPath $lockPath -Force
}
Write-Host "[OK] Gamb Maestro $version instalado. Skills: $($registry.skills.Count) em cada raiz global. Editores: $($editors.Name -join ', ')."
Write-Host '[OK] Versoes anteriores gerenciadas removidas. Configuracoes e outras extensoes preservadas. Abra uma nova sessao dos editores.'
