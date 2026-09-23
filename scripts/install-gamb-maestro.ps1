param(
  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path,
  [string]$CodexHome = $(if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME ".codex" })
)

$ErrorActionPreference = "Stop"

$skillsSource = Join-Path $RepoRoot "gamb-skills"
$registryPath = Join-Path $skillsSource "registry.json"
if (!(Test-Path $registryPath)) {
  throw "registry.json nao encontrado em $registryPath"
}

$registry = Get-Content $registryPath -Raw | ConvertFrom-Json
$destRoot = Join-Path $CodexHome "skills"
New-Item -ItemType Directory -Force -Path $destRoot | Out-Null

$installed = @()

foreach ($skill in $registry.skills) {
  $src = Join-Path $skillsSource $skill.name
  if (!(Test-Path $src)) {
    continue
  }

  $dst = Join-Path $destRoot $skill.name

  if (Test-Path $dst) {
    $backup = "$dst.backup-$(Get-Date -Format yyyyMMddHHmmss)"
    Copy-Item $dst $backup -Recurse -Force
  }

  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  Copy-Item (Join-Path $src "*") $dst -Recurse -Force
  $installed += $skill.name
}

$stateDir = Join-Path $HOME ".gamb-maestro"
New-Item -ItemType Directory -Force -Path $stateDir | Out-Null

$checkerSource = Join-Path $RepoRoot "scripts\check-gamb-maestro-update.ps1"
if (Test-Path $checkerSource) {
  Copy-Item $checkerSource (Join-Path $stateDir "check-update.ps1") -Force
}

$state = [ordered]@{
  ecosystem = "gamb-maestro"
  version = $registry.version
  revision = $registry.revision
  installedAt = (Get-Date).ToString("o")
  source = $RepoRoot
  codexHome = $CodexHome
  skills = $installed
}

$state | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $stateDir "install.json") -Encoding UTF8

Write-Host "[GAMB-MAESTRO] Instalacao concluida."
Write-Host "[GAMB-MAESTRO] Versao: $($registry.version) / $($registry.revision)"
Write-Host "[GAMB-MAESTRO] Skills instaladas: $($installed.Count)"
Write-Host "[GAMB-MAESTRO] Destino: $destRoot"
Write-Host "[GAMB-MAESTRO] Estado: $(Join-Path $stateDir "install.json")"
