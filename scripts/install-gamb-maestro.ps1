param(
  [string]$PackageRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path,
  [string]$TargetCodexHome = $(if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE ".codex" }),
  [string]$StateRoot = (Join-Path $env:USERPROFILE ".gamb-maestro"),
  [switch]$SkipVsix
)

$ErrorActionPreference = "Stop"
$skillsSource = Join-Path $PackageRoot "gamb-skills"
$registryPath = Join-Path $skillsSource "registry.json"
if (!(Test-Path -LiteralPath $registryPath)) { throw "Registry nao encontrado: $registryPath" }
$registry = Get-Content -LiteralPath $registryPath -Raw | ConvertFrom-Json
$version = [string]$registry.version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw "Versao invalida no registry: $version" }
$destination = Join-Path $TargetCodexHome "skills"
New-Item -ItemType Directory -Force -Path $destination | Out-Null
$stamp = Get-Date -Format "yyyyMMddHHmmss"
$installed = @()
foreach ($skill in $registry.skills) {
  $source = Join-Path $skillsSource $skill.name
  if (!(Test-Path -LiteralPath $source)) { continue }
  $target = Join-Path $destination $skill.name
  if (Test-Path -LiteralPath $target) {
    Copy-Item -LiteralPath $target -Destination "$target.backup-$stamp" -Recurse -Force
    Remove-Item -LiteralPath $target -Recurse -Force
  }
  New-Item -ItemType Directory -Force -Path $target | Out-Null
  Copy-Item -Path (Join-Path $source "*") -Destination $target -Recurse -Force
  $installed += $skill.name
}
$vsixInstalled = $false
if (!$SkipVsix) {
  $vsix = Get-ChildItem -LiteralPath $PackageRoot -Filter "gamb-maestro-vscode-$version.vsix" -File | Select-Object -First 1
  $code = Get-Command code -ErrorAction SilentlyContinue
  if ($vsix -and $code) { & $code.Source --install-extension $vsix.FullName --force; if ($LASTEXITCODE -ne 0) { throw "Falha ao instalar VSIX." }; $vsixInstalled = $true }
}
$stateDir = $StateRoot
New-Item -ItemType Directory -Force -Path $stateDir | Out-Null
$checker = Join-Path $PackageRoot "scripts\check-gamb-maestro-update.ps1"
if (Test-Path -LiteralPath $checker) { Copy-Item -LiteralPath $checker -Destination (Join-Path $stateDir "check-update.ps1") -Force }
$updater = Join-Path $PackageRoot "scripts\update-gamb-maestro.ps1"
$module = Join-Path $PackageRoot "scripts\GambMaestro.Update.psm1"
if (Test-Path -LiteralPath $updater) { Copy-Item -LiteralPath $updater -Destination (Join-Path $stateDir "update.ps1") -Force }
if (Test-Path -LiteralPath $module) { Copy-Item -LiteralPath $module -Destination (Join-Path $stateDir "GambMaestro.Update.psm1") -Force }
[ordered]@{ecosystem="gamb-maestro";version=$version;components=[ordered]@{windows=$version;skills=$version;vsix=$(if ($vsixInstalled) { $version } else { "not-installed" })};installedAt=(Get-Date).ToString("o");releasePage="https://gitlab.com/gamberine/gamb-maestro-gitlab-1.0.0/-/releases";codexHome=$TargetCodexHome;skills=$installed;vsixInstalled=$vsixInstalled} | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $stateDir "install.json") -Encoding UTF8
Write-Host "[GAMB-MAESTRO] Instalacao $version concluida. Skills: $($installed.Count). VSIX: $vsixInstalled"
