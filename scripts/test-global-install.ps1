$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$fixture = Join-Path $repo "outputs/test-global-$([Guid]::NewGuid().ToString('N'))"
$package = Join-Path $repo 'outputs/setup-1.1.0'
New-Item -ItemType Directory -Path $fixture | Out-Null
$roots = @('.codex/skills','.gemini/config/skills','.gemini/antigravity/skills')
foreach ($relative in $roots) {
  $root = Join-Path $fixture $relative
  foreach ($name in @('gamb-maestro','gamb-maestro.backup-20261001','.gamb-maestro-continue','custom-skill')) {
    New-Item -ItemType Directory -Force -Path (Join-Path $root $name) | Out-Null
    'preservar' | Set-Content -LiteralPath (Join-Path $root "$name/SKILL.md")
  }
}
$stateRoot = Join-Path $fixture '.gamb-maestro'
New-Item -ItemType Directory -Path $stateRoot | Out-Null
'{"version":"1.0.1","skills":["gamb-maestro"],"customSetting":"preservar"}' | Set-Content -LiteralPath (Join-Path $stateRoot 'install.json')
function Seed-Editor([string]$Directory,[string]$Exe,[string]$Wrapper,[string]$Data,[string]$Extensions,[string]$Profile) {
  $install = Join-Path $env:LOCALAPPDATA "Programs/$Directory"
  $text = Get-Content -LiteralPath (Join-Path $install "bin/$Wrapper") -Raw
  if ($text -notmatch '"%~dp0\.\.\\([^"\r\n]*cli\.js)"') { throw 'Wrapper desconhecido.' }
  $cli = Join-Path $install $Matches[1]
  $arguments = @('--user-data-dir',(Join-Path $fixture "AppData/Roaming/$Data"),'--extensions-dir',(Join-Path $fixture $Extensions),'--install-extension',(Join-Path $repo 'outputs/gamb-maestro-vscode-1.0.1.vsix'),'--force')
  if ($Profile) { $arguments += @('--profile',$Profile) }
  $previous = $env:ELECTRON_RUN_AS_NODE; $env:ELECTRON_RUN_AS_NODE = '1'
  $preference = $ErrorActionPreference
  try {
    $ErrorActionPreference = 'Continue'; & (Join-Path $install $Exe) $cli @arguments 2>&1 | Out-Host
    if ($LASTEXITCODE -ne 0) {
      $oldManifest = Join-Path $fixture "$Extensions/gamberine.gamb-maestro-vscode-1.0.1/package.json"
      if (!(Test-Path -LiteralPath $oldManifest) -or (Get-Content -LiteralPath $oldManifest -Raw | ConvertFrom-Json).version -ne '1.0.1') { throw 'Falha preparando VSIX antigo.' }
      Write-Host '[FIXTURE] CLI antigo falhou ao encerrar; payload antigo confirmado em disco para preparar o teste. O instalador em teste continua exigindo codigo zero.'
    }
  } finally { $env:ELECTRON_RUN_AS_NODE = $previous; $ErrorActionPreference = $preference }
}
Seed-Editor 'Microsoft VS Code' 'Code.exe' 'code.cmd' 'Code' '.vscode/extensions' ''
$storagePath = Join-Path $fixture 'AppData/Roaming/Code/User/globalStorage/storage.json'
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $storagePath) | Out-Null
'{"userDataProfiles":[{"location":"test-profile","name":"Perfil com espacos"}]}' | Set-Content -LiteralPath $storagePath
New-Item -ItemType Directory -Force -Path (Join-Path $fixture 'AppData/Roaming/Code/User/profiles/test-profile') | Out-Null
Seed-Editor 'Microsoft VS Code' 'Code.exe' 'code.cmd' 'Code' '.vscode/extensions' 'Perfil com espacos'
Seed-Editor 'Antigravity IDE' 'Antigravity IDE.exe' 'antigravity-ide.cmd' 'Antigravity IDE' '.antigravity-ide/extensions' ''
& (Join-Path $package 'scripts/install-global.ps1') -PackageRoot $package -IsolatedRoot $fixture
foreach ($relative in @('.codex/skills','.gemini/config/skills')) {
  $root = Join-Path $fixture $relative
  $registry = Get-Content -LiteralPath (Join-Path $package 'gamb-skills/registry.json') -Raw | ConvertFrom-Json
  foreach ($skill in $registry.skills) { if (!(Test-Path -LiteralPath (Join-Path $root "$($skill.name)/SKILL.md"))) { throw "Skill ausente: $($skill.name)" } }
  if ((Get-Content -LiteralPath (Join-Path $root 'custom-skill/SKILL.md') -Raw).Trim() -ne 'preservar') { throw 'Skill de terceiro alterada.' }
  if (Test-Path -LiteralPath (Join-Path $root 'gamb-maestro.backup-20261001')) { throw 'Backup antigo nao removido.' }
  if (Test-Path -LiteralPath (Join-Path $root '.gamb-maestro-continue')) { throw 'Duplicata antiga nao removida.' }
}
if (Test-Path -LiteralPath (Join-Path $fixture '.gemini/antigravity/skills/gamb-maestro')) { throw 'Skill legada nao removida.' }
foreach ($relative in @('.vscode/extensions','.antigravity-ide/extensions')) {
  $old = @(Get-ChildItem -LiteralPath (Join-Path $fixture $relative) -Directory | Where-Object { $_.Name -like 'gamberine.gamb-maestro-vscode-*' -and $_.Name -notlike '*-1.1.0' })
  if ($old.Count) { throw 'Diretorio antigo de extensao permaneceu.' }
}
$installed = Get-Content -LiteralPath (Join-Path $stateRoot 'install.json') -Raw | ConvertFrom-Json
if ($installed.customSetting -ne 'preservar') { throw 'Configuracao local perdida.' }
$codeEditor = $installed.editors | Where-Object Name -eq 'VS Code'
if ($codeEditor.Profiles -notcontains 'Perfil com espacos') { throw 'Perfil nomeado nao descoberto.' }
& (Join-Path $package 'scripts/install-global.ps1') -PackageRoot $package -IsolatedRoot $fixture
if (@(Get-ChildItem -LiteralPath $stateRoot -Directory -Filter 'install-pending-*').Count) { throw 'Copia temporaria permaneceu.' }
$broken = Join-Path $fixture 'broken-package'
Copy-Item -LiteralPath $package -Destination $broken -Recurse -Force
'VSIX invalido' | Set-Content -LiteralPath (Join-Path $broken 'gamb-maestro-vscode-1.1.0.vsix')
$before = Get-Content -LiteralPath (Join-Path $fixture '.codex/skills/gamb-maestro/SKILL.md') -Raw
$failed = $false
try { & (Join-Path $package 'scripts/install-global.ps1') -PackageRoot $broken -IsolatedRoot $fixture } catch { $failed = $true }
if (!$failed) { throw 'VSIX corrompido deveria falhar.' }
if ((Get-Content -LiteralPath (Join-Path $fixture '.codex/skills/gamb-maestro/SKILL.md') -Raw) -ne $before) { throw 'Rollback nao restaurou skill.' }
if ((Get-Content -LiteralPath (Join-Path $stateRoot 'install.json') -Raw | ConvertFrom-Json).customSetting -ne 'preservar') { throw 'Rollback perdeu configuracao.' }
if (@(Get-ChildItem -LiteralPath $stateRoot -Directory -Filter 'install-pending-*').Count) { throw 'Transacao nao limpa apos rollback.' }
Write-Host "[OK] Atualizacao 1.0.1 -> 1.1.0, dois editores, perfil nomeado, 22 skills por raiz, limpeza limitada e reinstalacao. Fixture: $fixture"
