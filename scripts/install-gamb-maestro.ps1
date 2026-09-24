$ErrorActionPreference="Stop"
$Url="https://gamberine.github.io/gamb-maestro/install.ps1"

Write-Host "[GAMB-MAESTRO] Instalacao por clone local foi substituida pela distribuicao global."
Write-Host "[GAMB-MAESTRO] Fonte: $Url"

$remote=Invoke-RestMethod $Url -TimeoutSec 30
Invoke-Expression $remote
