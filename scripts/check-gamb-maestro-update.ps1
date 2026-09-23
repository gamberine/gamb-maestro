param(
  [string]$StateFile = (Join-Path $HOME ".gamb-maestro\install.json"),
  [switch]$Quiet
)

$ErrorActionPreference = "Stop"

function Write-Gamb([string]$Message) {
  if (-not $Quiet) {
    Write-Host "[GAMB-MAESTRO] $Message"
  }
}

if (!(Test-Path $StateFile)) {
  Write-Gamb "Instalacao nao encontrada."
  exit 2
}

$state = Get-Content $StateFile -Raw | ConvertFrom-Json
$repoRoot = $state.source

if (!(Test-Path (Join-Path $repoRoot ".git"))) {
  Write-Gamb "Repositorio de origem indisponivel: $repoRoot"
  exit 3
}

Push-Location $repoRoot
try {
  git fetch --quiet origin main
  if ($LASTEXITCODE -ne 0) {
    Write-Gamb "Nao foi possivel consultar origin/main."
    exit 4
  }

  $channelRaw = git show "origin/main:distribution/channel-stable.json" 2>$null
  if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($channelRaw)) {
    Write-Gamb "Canal stable ainda nao esta disponivel em origin/main."
    exit 5
  }

  $channel = ($channelRaw -join [Environment]::NewLine) | ConvertFrom-Json
  $installedVersion = [string]$state.version
  $availableVersion = [string]$channel.version

  if ($installedVersion -eq $availableVersion) {
    Write-Gamb "Versao atualizada: $installedVersion."
    exit 0
  }

  Write-Gamb "Atualizacao disponivel: $installedVersion -> $availableVersion ($($channel.revision))."
  Write-Gamb "Instalacao automatica nao sera executada."
  Write-Gamb "Abra: $($channel.install_page)"
  exit 10
}
finally {
  Pop-Location
}
