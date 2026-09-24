param([switch]$Quiet)

$ErrorActionPreference="Stop"
$BaseUrl="https://gamberine.github.io/gamb-maestro"
$StateFile=Join-Path $HOME ".gamb-maestro\state\install.json"

function Say([string]$m){ if(-not $Quiet){ Write-Host "[GAMB-MAESTRO] $m" } }

if(!(Test-Path $StateFile)){ Say "Nao instalado."; exit 2 }
$state=Get-Content $StateFile -Raw | ConvertFrom-Json
try { $channel=Invoke-RestMethod "$BaseUrl/channel.json" -TimeoutSec 20 }
catch { Say "Canal stable indisponivel."; exit 3 }

if([string]$state.version -eq [string]$channel.version){
  Say "Atualizado: $($state.version)."
  exit 0
}
Say "Atualizacao disponivel: $($state.version) -> $($channel.version) ($($channel.revision))."
Say "Instalacao nao automatica. Execute: irm $BaseUrl/install.ps1 | iex"
exit 10
