param([string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path)
$ErrorActionPreference = 'Stop'
$version = (Get-Content -LiteralPath (Join-Path $RepoRoot 'package.json') -Raw | ConvertFrom-Json).version
$package = Join-Path $RepoRoot "outputs/gamb-maestro-$version-windows"
$testRoot = Join-Path $RepoRoot 'outputs/validation-install'
if (Test-Path -LiteralPath $testRoot) { throw 'Use um diretorio de validacao novo; nao sobrescreva evidencias.' }
$profile = Join-Path $testRoot 'codex'
$stateRoot = Join-Path $testRoot 'state'
& (Join-Path $package 'install.ps1') -TargetCodexHome $profile -StateRoot $stateRoot -SkipVsix
$stateFile = Join-Path $stateRoot 'install.json'
$state = Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
$registry = Get-Content -LiteralPath (Join-Path $package 'gamb-skills/registry.json') -Raw | ConvertFrom-Json
if ($state.skills.Count -ne $registry.skills.Count -or $state.version -ne $version) { throw 'Instalacao incompleta.' }
if (!(Test-Path -LiteralPath (Join-Path $profile 'skills/gamb-computer-use/capability.json'))) { throw 'Computer Use ausente.' }
if (!(Test-Path -LiteralPath (Join-Path $profile 'skills/gamb-maestro-continue/SKILL.md'))) { throw 'Continue ausente.' }
if (Test-Path -LiteralPath (Join-Path $profile 'skills/.gamb-maestro-continue')) { throw 'Continue duplicada.' }
$state | Add-Member -NotePropertyName customSetting -NotePropertyValue 'preservar'
$state | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $stateFile -Encoding UTF8
$marker = Join-Path $profile 'skills/gamb-maestro/local-marker.txt'
'recuperavel' | Set-Content -LiteralPath $marker
& (Join-Path $package 'install.ps1') -TargetCodexHome $profile -StateRoot $stateRoot -SkipVsix
$state = Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
if ($state.customSetting -ne 'preservar') { throw 'Configuracao local perdida.' }
& (Join-Path $package 'scripts/update-gamb-maestro.ps1') -StateFile $stateFile -RollbackLatest -Approve
if ((Get-Content -LiteralPath $marker -Raw).Trim() -ne 'recuperavel') { throw 'Recuperacao da instalacao falhou.' }

# Exercise the real packaged updater with local artifacts, never a global profile.
$state.version = '1.0.1'
$state | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $stateFile -Encoding UTF8
$channel = Get-Content -LiteralPath (Join-Path $RepoRoot 'distribution/channel-stable.json') -Raw | ConvertFrom-Json
$channel.publication_status = 'published'
$channel.manifest.url = Join-Path $RepoRoot 'outputs/MANIFEST-SHA256.txt'
foreach ($name in @('skills','windows')) { $channel.components.$name.url = Join-Path $RepoRoot "outputs/$($channel.components.$name.artifact)" }
$channelFile = Join-Path $testRoot 'channel-fixture.json'
$channel | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $channelFile -Encoding UTF8
& (Join-Path $package 'scripts/update-gamb-maestro.ps1') -StateFile $stateFile -ChannelFile $channelFile -Component skills,windows -Approve
$state = Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
if ($state.version -ne $version -or $state.customSetting -ne 'preservar') { throw 'Atualizacao real local falhou.' }
& (Join-Path $package 'scripts/update-gamb-maestro.ps1') -StateFile $stateFile -RollbackLatest -Approve
$restored = Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
if ($restored.version -ne '1.0.1' -or !(Test-Path -LiteralPath $marker)) { throw 'Rollback da atualizacao falhou.' }
Write-Host "[OK] $($registry.skills.Count) skills, Computer Use, configuracao preservada, reinstalacao, update local e rollback verificados."
