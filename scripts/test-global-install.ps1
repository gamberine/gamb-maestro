param([string[]]$EditorPath=@(),[string[]]$EditorId=@())
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$fixture = Join-Path $repo "outputs/test-global-$([Guid]::NewGuid().ToString('N'))"
$version = (Get-Content -LiteralPath (Join-Path $repo 'package.json') -Raw | ConvertFrom-Json).version
$package = Join-Path $repo "outputs/setup-$version"
if (!(Test-Path -LiteralPath $package -PathType Container)) { throw 'Gere o pacote atual antes de testar.' }
Import-Module (Join-Path $package 'scripts/GambMaestro.Editors.psm1') -Force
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
$editors = @(Select-GambEditors -Inventory @(Get-GambEditorInventory -ProfileRoot $fixture -IsolatedRoot $fixture -EditorPath $EditorPath) -EditorId $EditorId)
$oldVsix = Join-Path $repo 'outputs/gamb-maestro-vscode-1.0.1.vsix'
foreach ($editor in $editors) {
  # A portable host can override --user-data-dir; discovery excludes it in isolated tests.
  Install-GambEditorVsix $editor $oldVsix '1.0.1'
  $storagePath = Join-Path $editor.Data 'User/globalStorage/storage.json'
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $storagePath),(Join-Path $editor.Data 'User/profiles/test-profile') | Out-Null
  $storage = if (Test-Path -LiteralPath $storagePath) { Get-Content -LiteralPath $storagePath -Raw | ConvertFrom-Json } else { [pscustomobject]@{} }
  $storage | Add-Member -NotePropertyName userDataProfiles -NotePropertyValue @([pscustomobject]@{location='test-profile';name='Perfil com espacos'}) -Force
  $storage | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $storagePath -Encoding UTF8
  $editor.Profiles = @('','Perfil com espacos')
  Install-GambEditorVsix $editor $oldVsix '1.0.1'
}
& (Join-Path $package 'scripts/install-global.ps1') -PackageRoot $package -IsolatedRoot $fixture -EditorPath $EditorPath -EditorId $EditorId
foreach ($relative in @('.codex/skills','.gemini/config/skills')) {
  $root = Join-Path $fixture $relative
  $registry = Get-Content -LiteralPath (Join-Path $package 'gamb-skills/registry.json') -Raw | ConvertFrom-Json
  foreach ($skill in $registry.skills) { if (!(Test-Path -LiteralPath (Join-Path $root "$($skill.name)/SKILL.md"))) { throw "Skill ausente: $($skill.name)" } }
  if ((Get-Content -LiteralPath (Join-Path $root 'custom-skill/SKILL.md') -Raw).Trim() -ne 'preservar') { throw 'Skill de terceiro alterada.' }
  if (Test-Path -LiteralPath (Join-Path $root 'gamb-maestro.backup-20261001')) { throw 'Backup antigo nao removido.' }
  if (Test-Path -LiteralPath (Join-Path $root '.gamb-maestro-continue')) { throw 'Duplicata antiga nao removida.' }
}
if (Test-Path -LiteralPath (Join-Path $fixture '.gemini/antigravity/skills/gamb-maestro')) { throw 'Skill legada nao removida.' }
foreach ($editor in $editors) {
  $old = @(Get-ChildItem -LiteralPath $editor.Extensions -Directory | Where-Object { $_.Name -like 'gamberine.gamb-maestro-vscode-*' -and $_.Name -notlike "*-$version" })
  if ($old.Count) { throw 'Diretorio antigo de extensao permaneceu.' }
}
$installed = Get-Content -LiteralPath (Join-Path $stateRoot 'install.json') -Raw | ConvertFrom-Json
if ($installed.customSetting -ne 'preservar') { throw 'Configuracao local perdida.' }
if ($installed.version -ne $version -or $installed.editors.Count -ne $editors.Count) { throw 'Estado dos editores incorreto.' }
foreach ($editor in $installed.editors) {
  if ($editor.Profiles -notcontains 'Perfil com espacos') { throw 'Perfil nomeado nao descoberto.' }
}
& (Join-Path $package 'scripts/install-global.ps1') -PackageRoot $package -IsolatedRoot $fixture -EditorPath $EditorPath -EditorId $EditorId
if (@(Get-ChildItem -LiteralPath $stateRoot -Directory -Filter 'install-pending-*').Count) { throw 'Copia temporaria permaneceu.' }
$broken = Join-Path $fixture 'broken-package'
Copy-Item -LiteralPath $package -Destination $broken -Recurse -Force
'VSIX invalido' | Set-Content -LiteralPath (Join-Path $broken "gamb-maestro-vscode-$version.vsix")
$before = Get-Content -LiteralPath (Join-Path $fixture '.codex/skills/gamb-maestro/SKILL.md') -Raw
$failed = $false
try { & (Join-Path $package 'scripts/install-global.ps1') -PackageRoot $broken -IsolatedRoot $fixture -EditorPath $EditorPath -EditorId $EditorId } catch { $failed = $true }
if (!$failed) { throw 'VSIX corrompido deveria falhar.' }
if ((Get-Content -LiteralPath (Join-Path $fixture '.codex/skills/gamb-maestro/SKILL.md') -Raw) -ne $before) { throw 'Rollback nao restaurou skill.' }
if ((Get-Content -LiteralPath (Join-Path $stateRoot 'install.json') -Raw | ConvertFrom-Json).customSetting -ne 'preservar') { throw 'Rollback perdeu configuracao.' }
if (@(Get-ChildItem -LiteralPath $stateRoot -Directory -Filter 'install-pending-*').Count) { throw 'Transacao nao limpa apos rollback.' }
Write-Host "[OK] Atualizacao 1.0.1 -> $version, $($editors.Count) editores, perfil nomeado, $($registry.skills.Count) skills por raiz, limpeza limitada e reinstalacao. Fixture: $fixture"
