param(
  [string]$StateFile = (Join-Path $env:USERPROFILE ".gamb-maestro\install.json"),
  [string]$ChannelUrl = "https://gitlab.com/gamberine/gamb-maestro/-/raw/main/distribution/channel-stable.json",
  [switch]$Quiet
)

$ErrorActionPreference = "Stop"

function Write-Gamb([string]$Message) {
  if (-not $Quiet) { Write-Host "[GAMB-MAESTRO] $Message" }
}

if (!(Test-Path -LiteralPath $StateFile)) {
  Write-Gamb "Instalacao nao encontrada."
  exit 2
}

$state = Get-Content -LiteralPath $StateFile -Raw | ConvertFrom-Json
try {
  $channel = Invoke-RestMethod -Uri $ChannelUrl -Method Get -TimeoutSec 20
}
catch {
  Write-Gamb "Nao foi possivel consultar o canal stable no GitLab."
  exit 4
}

$installedVersion = [string]$state.version
$availableVersion = [string]$channel.version
if ($installedVersion -eq $availableVersion) {
  Write-Gamb "Versao atualizada: $installedVersion."
  exit 0
}

Write-Gamb "Atualizacao disponivel: $installedVersion -> $availableVersion."
Write-Gamb "Nenhum componente sera baixado ou instalado sem confirmacao."
Write-Gamb "Abra: $($channel.release_page)"
exit 10
