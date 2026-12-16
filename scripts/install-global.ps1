param(
  [string]$PackageRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
  [string]$IsolatedRoot
)
$ErrorActionPreference = 'Stop'
$extensionId = 'gamberine.gamb-maestro-vscode'
$registry = Get-Content -LiteralPath (Join-Path $PackageRoot 'gamb-skills/registry.json') -Raw -Encoding UTF8 | ConvertFrom-Json
Import-Module (Join-Path $PSScriptRoot 'GambMaestro.Update.psm1') -Force
$knownFile = (Join-Path $PackageRoot 'gamb-skills/previous-skill-hashes.json')
$knownFiles = if (Test-Path -LiteralPath $knownFile) { Get-Content -LiteralPath $knownFile -Raw | ConvertFrom-Json }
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

# Use only official editor CLIs. Never launch an agent/provider command.
$editors = @()
$definitions = @(
  @{Name='VS Code'; Directory='Microsoft VS Code'; Exe='Code.exe'; Wrapper='code.cmd'; Extensions='.vscode/extensions'; Data='Code'},
  @{Name='Antigravity'; Directory='Antigravity IDE'; Exe='Antigravity IDE.exe'; Wrapper='antigravity-ide.cmd'; Extensions='.antigravity-ide/extensions'; Data='Antigravity IDE'}
)
foreach ($definition in $definitions) {
  $candidates = @((Join-Path $env:LOCALAPPDATA "Programs/$($definition.Directory)"))
  if ($env:ProgramFiles) { $candidates += Join-Path $env:ProgramFiles $definition.Directory }
  $command = Get-Command $definition.Wrapper -ErrorAction SilentlyContinue
  if ($command) { $candidates = @((Split-Path -Parent (Split-Path -Parent $command.Source))) + $candidates }
  $install = $candidates | Where-Object { Test-Path -LiteralPath (Join-Path $_ $definition.Exe) } | Select-Object -First 1
  if (!$install) { Write-Host "[IGNORADO] $($definition.Name) nao instalado."; continue }
  $wrapper = Join-Path $install "bin/$($definition.Wrapper)"
  $text = Get-Content -LiteralPath $wrapper -Raw -Encoding UTF8
  if ($text -notmatch '"%~dp0\.\.\\([^"\r\n]*cli\.js)"') { throw "CLI oficial nao reconhecido: $wrapper" }
  $cli = Join-Path $install $Matches[1]
  if (!(Test-Path -LiteralPath $cli)) { throw "CLI ausente: $cli" }
  $data = if ($IsolatedRoot) { Join-Path $profileRoot "AppData/Roaming/$($definition.Data)" } else { Join-Path $env:APPDATA $definition.Data }
  $profiles = @('')
  $storage = Join-Path $data 'User/globalStorage/storage.json'
  if (Test-Path -LiteralPath $storage) {
    $settings = Get-Content -LiteralPath $storage -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($settings.PSObject.Properties['userDataProfiles']) { $profiles += @($settings.userDataProfiles | ForEach-Object { [string]$_.name } | Where-Object { $_ }) }
  }
  $editors += [pscustomobject]@{Name=$definition.Name; Exe=(Join-Path $install $definition.Exe); Cli=$cli; Extensions=(Join-Path $profileRoot $definition.Extensions); Data=$data; Profiles=@($profiles | Select-Object -Unique)}
}
if (!$editors.Count) { throw 'Instale primeiro VS Code ou Antigravity. Nenhum arquivo foi alterado.' }
if (!$IsolatedRoot) {
  foreach ($editor in $editors) {
    $running = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $editor.Exe })
    if ($running.Count) { throw "Feche $($editor.Name) para limpar versoes antigas com seguranca. Nenhum editor sera fechado automaticamente." }
  }
}
function Invoke-Editor($Editor, [string[]]$CliArguments) {
  $info = New-Object System.Diagnostics.ProcessStartInfo
  $info.FileName = $Editor.Exe
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $info.EnvironmentVariables['ELECTRON_RUN_AS_NODE'] = '1'
  $info.EnvironmentVariables['VSCODE_DEV'] = ''
  $allArguments = @($Editor.Cli,'--user-data-dir',$Editor.Data,'--extensions-dir',$Editor.Extensions) + $CliArguments
  $info.Arguments = ($allArguments | ForEach-Object {
    $quoted = [regex]::Replace([string]$_, '(\\*)"', '$1$1\"')
    '"' + [regex]::Replace($quoted, '(\\+)$', '$1$1') + '"'
  }) -join ' '
  $process = New-Object System.Diagnostics.Process
  $process.StartInfo = $info
  try {
    Write-Host "[CLI] $($Editor.Name): $($CliArguments[0])"
    for ($attempt = 1; $attempt -le 2; $attempt++) {
    [void]$process.Start()
    $stdout = $process.StandardOutput.ReadToEndAsync()
    $stderr = $process.StandardError.ReadToEndAsync()
    if (!$process.WaitForExit(120000)) { $process.Kill(); throw 'CLI excedeu o prazo de dois minutos.' }
    $outputText = $stdout.GetAwaiter().GetResult()
    $errorText = $stderr.GetAwaiter().GetResult()
    if ($process.ExitCode -eq 134 -and $attempt -eq 1) {
      Write-Warning "Falha nativa ao encerrar o CLI de $($Editor.Name). Uma unica retentativa da operacao local idempotente."
      $process.Dispose()
      $process = New-Object System.Diagnostics.Process
      $process.StartInfo = $info
      continue
    }
    if ($process.ExitCode -ne 0) { throw "CLI de $($Editor.Name) falhou, codigo $($process.ExitCode). $errorText" }
    return @($outputText -split '\r?\n' | Where-Object { $_ } | ForEach-Object { $_.Trim() })
    }
  } finally { $process.Dispose() }
}
$removals = @()
foreach ($root in @($skillRoots) + @($legacyRoots)) {
  if (!(Test-Path -LiteralPath $root)) { continue }
  foreach ($directory in Get-ChildItem -LiteralPath $root -Directory -Force) {
    if (Is-ManagedSkill $directory.Name) { Assert-Child $directory.FullName $root; $removals += [pscustomobject]@{Path=$directory.FullName; Root=$root} }
  }
}
foreach ($root in $skillRoots) { foreach ($name in @($registry.skills.name)) { Assert-Child (Join-Path $root $name) $root } }
foreach ($editor in $editors) {
  foreach ($profile in $editor.Profiles) {
    $argsForProfile = @('--list-extensions','--show-versions')
    if ($profile) { $argsForProfile += @('--profile',$profile) }
    $list = @(Invoke-Editor $editor $argsForProfile)
    foreach ($line in $list) {
      if ($line -match ('^' + [regex]::Escape($extensionId) + '@(.+)$') -and [version]$Matches[1] -gt [version]$version) { throw 'Extensao mais nova instalada. Rebaixamento bloqueado.' }
    }
  }
}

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
  foreach ($removal in $removals) { Capture $removal.Path $removal.Root }
  foreach ($root in $skillRoots) { foreach ($name in @($registry.skills.name)) { Capture (Join-Path $root $name) $root } }
  foreach ($editor in $editors) {
    Capture (Join-Path $editor.Extensions 'extensions.json') $editor.Extensions
    Capture (Join-Path $editor.Extensions '.obsolete') $editor.Extensions
    Capture (Join-Path $editor.Data 'User/extensions.json') $editor.Data
    Capture (Join-Path $editor.Extensions "$extensionId-$version") $editor.Extensions
    if (Test-Path -LiteralPath $editor.Extensions) {
      foreach ($dir in Get-ChildItem -LiteralPath $editor.Extensions -Directory) {
        if ($dir.Name -match ('^' + [regex]::Escape($extensionId) + '-\d+\.\d+\.\d+(?:-[A-Za-z0-9-]+)?$')) { Capture $dir.FullName $editor.Extensions }
      }
    }
    $profileRootPath = Join-Path $editor.Data 'User/profiles'
    if (Test-Path -LiteralPath $profileRootPath) { Get-ChildItem -LiteralPath $profileRootPath -Filter 'extensions.json' -Recurse -File | ForEach-Object { Capture $_.FullName $editor.Data } }
  }
  $snapshots | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $transaction 'rollback.json') -Encoding UTF8
  foreach ($removal in $removals) { Assert-Child $removal.Path $removal.Root; Remove-Item -LiteralPath $removal.Path -Recurse -Force }
  foreach ($root in $skillRoots) {
    New-Item -ItemType Directory -Force -Path $root | Out-Null
    foreach ($skill in $registry.skills) {
      $folder = if ($skill.PSObject.Properties['path']) { [string]$skill.path } else { [string]$skill.name }
      Copy-Item -LiteralPath (Join-Path $PackageRoot "gamb-skills/$folder") -Destination (Join-Path $root $skill.name) -Recurse -Force
      $installedPath = Join-Path $root $skill.name
      Restore-GambLocalEdits $snapshots[$installedPath].Copy $installedPath $skill.name $knownFiles
    }
  }
  foreach ($editor in $editors) {
    foreach ($profile in $editor.Profiles) {
      $profileArgs = if ($profile) { @('--profile',$profile) } else { @() }
      Invoke-Editor $editor (@('--install-extension',$vsix,'--force') + $profileArgs) | Out-Host
      $list = @(Invoke-Editor $editor (@('--list-extensions','--show-versions') + $profileArgs))
      if ($list -notcontains "$extensionId@$version") { throw "Versao nao confirmada em $($editor.Name), perfil '$profile'." }
    }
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
  $values = @{version=$version;ecosystem='gamb-maestro';installerRevision=2;skills=@($registry.skills.name);skillRoots=$skillRoots;editors=@($editors | Select-Object Name,Profiles,Extensions);components=@{skills=$version;vsix=$version;windows=$version};codexHome=(Split-Path -Parent $skillRoots[0]);installedAt=(Get-Date).ToString('o')}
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
