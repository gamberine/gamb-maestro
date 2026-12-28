$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'GambMaestro.Editors.psm1') -Force
$temp = Join-Path ([IO.Path]::GetTempPath()) "gamb-editor-test-$([Guid]::NewGuid().ToString('N'))"
$profile = Join-Path $temp 'profile'
New-Item -ItemType Directory -Force -Path $profile | Out-Null
function Assert($Condition,[string]$Message) { if (!$Condition) { throw $Message } }
function New-FakeHost([string]$Name,[string]$Exe,[string]$Application,[string]$Version,[switch]$Portable) {
  $folder = Join-Path $temp $Name
  $app = Join-Path $folder 'resources/app'
  New-Item -ItemType Directory -Force -Path (Join-Path $app 'out') | Out-Null
  New-Item -ItemType File -Force -Path (Join-Path $folder $Exe),(Join-Path $app 'out/cli.js') | Out-Null
  @{applicationName=$Application} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $app 'product.json') -Encoding UTF8
  @{version=$Version} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $app 'package.json') -Encoding UTF8
  if ($Portable) { New-Item -ItemType Directory -Path (Join-Path $folder 'data') | Out-Null }
  return $folder
}
try {
  $insider = New-FakeHost 'custom folder for insiders' 'Code - Insiders.exe' 'code-insiders' '1.105.0-insider'
  $only = @(Get-GambEditorInventory -ProfileRoot $profile -IsolatedRoot $profile -OnlyPaths -EditorPath $insider)
  $selected = @(Select-GambEditors -Inventory $only)
  Assert ($selected.Count -eq 1 -and $selected[0].Id -eq 'insiders') 'Only Insiders must be selectable.'
  Assert ($selected[0].Extensions -eq (Join-Path $profile '.vscode-insiders/extensions')) 'Insiders must not use stable extension root.'
  Assert ($selected[0].Data -eq (Join-Path $profile 'AppData/Roaming/Code - Insiders')) 'Insiders data root incorrect.'
  Assert (!(Test-Path -LiteralPath $selected[0].Extensions)) 'Discovery must be read only.'

  # Replicate the actual 1.152.0-insider layout observed on Windows:
  # wrapper points to a commit-named subdirectory rather than root resources/.
  $nested = New-FakeHost 'versioned Insiders' 'Code - Insiders.exe' 'code-insiders' '1.152.0-insider'
  New-Item -ItemType Directory -Path (Join-Path $nested 'c8a9e84ff2'),(Join-Path $nested 'bin') | Out-Null
  Move-Item -LiteralPath (Join-Path $nested 'resources') -Destination (Join-Path $nested 'c8a9e84ff2/resources')
  '"%~dp0..\Code - Insiders.exe" "%~dp0..\c8a9e84ff2\resources\app\out\cli.js" %*' | Set-Content -LiteralPath (Join-Path $nested 'bin/code-insiders.cmd') -Encoding UTF8
  $versioned = @(Get-GambEditorInventory -ProfileRoot $profile -IsolatedRoot $profile -OnlyPaths -EditorPath $nested | Where-Object Compatible)
  Assert ($versioned.Count -eq 1 -and $versioned[0].Version -eq '1.152.0-insider') 'Versioned layout not detected.'
  Assert ($versioned[0].Cli -eq (Join-Path $nested 'c8a9e84ff2/resources/app/out/cli.js')) 'Versioned wrapper was not resolved.'
  # When a wrapper uses an unexpected traversal it must not be followed or executed.
  '"%~dp0..\Code - Insiders.exe" "%~dp0..\..\outside\resources\app\out\cli.js" %*' | Set-Content -LiteralPath (Join-Path $nested 'bin/code-insiders.cmd') -Encoding UTF8
  $badWrapper = @(Get-GambEditorInventory -ProfileRoot $profile -IsolatedRoot $profile -OnlyPaths -EditorPath $nested | Where-Object Compatible)
  Assert ($badWrapper.Count -eq 0) 'Wrapper with path traversal must be rejected.'

  $stable = New-FakeHost 'stable' 'Code.exe' 'code' '1.104.0'
  $ag = New-FakeHost 'antigravity' 'Antigravity IDE.exe' 'antigravity-ide' '1.2.0'
  $cursor = New-FakeHost 'cursor' 'Cursor.exe' 'cursor' '1.2.0'
  $portable = New-FakeHost 'portable' 'Code.exe' 'code' '1.104.0' -Portable
  $old = New-FakeHost 'old' 'Code - Insiders.exe' 'code-insiders' '1.96.0'
  $fake = New-FakeHost 'wrong identity' 'Code.exe' 'not-code' '1.200.0'
  $inventory = @(Get-GambEditorInventory -ProfileRoot $profile -IsolatedRoot $profile -OnlyPaths -EditorPath @($insider,$stable,$ag,$cursor,$portable,$old,$fake))
  $available = @($inventory | Where-Object Compatible)
  Assert ($available.Count -eq 3) 'Expected Stable, Insiders, Antigravity only.'
  Assert (($inventory | Where-Object Path -eq $cursor).Status -match 'nao homologado') 'Other editor status not shown.'
  Assert (!(($inventory | Where-Object Path -eq $old).Compatible)) 'Old API should not be selectable.'
  Assert (!(($inventory | Where-Object Path -eq $fake).Compatible)) 'Mismatched product identity should not be selectable.'
  Assert (!(($inventory | Where-Object Path -eq $portable).Compatible)) 'Real portable storage prohibited during isolated execution.'
  $chosen = @(Select-GambEditors -Inventory $inventory -EditorId @('insiders'))
  Assert ($chosen.Count -eq 1 -and $chosen[0].Id -eq 'insiders') 'Explicit editor selection incorrect.'
  $portableInventory = @(Get-GambEditorInventory -ProfileRoot $profile -OnlyPaths -EditorPath $portable)
  $portableHost = @($portableInventory | Where-Object Compatible)[0]
  Assert ($portableHost.Portable -and $portableHost.Extensions -eq (Join-Path $portable 'data/extensions')) 'Portable extension root incorrect.'
  Assert ($portableHost.Data -eq (Join-Path $portable 'data/user-data')) 'Portable data root incorrect.'

  $storage = Join-Path $selected[0].Data 'User/globalStorage/storage.json'
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $storage) | Out-Null
  '{"userDataProfiles":[{"name":"Perfil com espacos"}]}' | Set-Content -LiteralPath $storage
  $again = @(Get-GambEditorInventory -ProfileRoot $profile -IsolatedRoot $profile -OnlyPaths -EditorPath $insider | Where-Object Compatible)
  Assert ($again[0].Profiles -contains 'Perfil com espacos') 'Named profile not discovered.'
  $backupTargets = @(Get-GambEditorBackupTargets $again[0] '1.2.2')
  Assert ($backupTargets -contains (Join-Path $again[0].Extensions 'gamberine.gamb-maestro-vscode-1.2.2')) 'Rollback should capture new VSIX folder.'
  Assert ($backupTargets -notcontains (Join-Path $profile '.vscode/extensions/extensions.json')) 'Rollback must not touch stable profile.'

  $failed=$false
  try { Select-GambEditors -Inventory @(Get-GambEditorInventory -ProfileRoot $profile -OnlyPaths -EditorPath $cursor) | Out-Null } catch { $failed=$true }
  Assert $failed 'Unsupported-only installation must be rejected.'
  $failed=$false
  try { Select-GambEditors -Inventory $inventory -EditorId @('cursor') | Out-Null } catch { $failed=$true }
  Assert $failed 'Unsupported explicit selection must be rejected.'
  Write-Host '[OK] Synthetic discovery: only-Insiders, versioned CLI, unsafe wrapper rejected, three hosts, custom paths, portable isolation, old API, unrelated editor, wrong product, named profiles and backup boundaries.'
} finally {
  Remove-Item -LiteralPath $temp -Recurse -Force
}
