param(
  [string]$StateFile = (Join-Path $env:USERPROFILE ".gamb-maestro\install.json"),
  [string]$ChannelUrl = "https://github.com/gamberine/gamb-maestro/releases/latest/download/channel-stable.json",
  [string]$ChannelFile,
  [switch]$Quiet
)

$ErrorActionPreference = "Stop"
Import-Module (Join-Path $PSScriptRoot "GambMaestro.Update.psm1") -Force

function Write-Gamb([string]$Message) {
  if (-not $Quiet) { Write-Host "[GAMB-MAESTRO] $Message" }
}

if (!(Test-Path -LiteralPath $StateFile)) {
  Write-Gamb "Instalacao nao encontrada."
  exit 2
}

$state = Get-Content -LiteralPath $StateFile -Raw | ConvertFrom-Json
try {
  $channel = if ($ChannelFile) { Get-Content -LiteralPath $ChannelFile -Raw | ConvertFrom-Json } else { Get-GambReleaseChannel $ChannelUrl }
}
catch {
  Write-Gamb "Nao foi possivel consultar o canal stable no GitHub."
  exit 4
}

if ($channel.PSObject.Properties['publication_status'] -and [string]$channel.publication_status -ne 'published') {
  Write-Gamb "Canal em validacao. Nenhuma atualizacao sera oferecida antes da publicacao."
  exit 0
}

$installedVersion = [string]$state.version
$availableVersion = [string]$channel.version
$updates = @()
foreach ($name in @('windows','vsix','skills')) {
  $installed = if ($state.components -and $state.components.$name) { [string]$state.components.$name } else { $installedVersion }
  $available = if ($channel.components -and $channel.components.$name) { [string]$channel.components.$name.version } else { $availableVersion }
  if ($installed -ne $available) { $updates += [pscustomobject]@{name=$name;installed=$installed;available=$available} }
}
if ([version]$installedVersion -gt [version]$availableVersion) { Write-Gamb "Versao instalada posterior ao canal publicado."; exit 0 }
if ($installedVersion -eq $availableVersion -and $updates.Count -eq 0) {
  Write-Gamb "Versao atualizada: $installedVersion."
  exit 0
}

Write-Gamb "Atualizacao disponivel: $installedVersion -> $availableVersion."
Write-Gamb "Nenhum componente sera baixado ou instalado sem confirmacao."
foreach ($update in $updates) { Write-Gamb "Componente disponivel: $($update.name) $($update.installed) -> $($update.available)" }
Write-Gamb "Para escolher componentes: .\update.ps1 -Component vsix,skills -Approve"
Write-Gamb "Abra: $($channel.release_page)"
exit 10
