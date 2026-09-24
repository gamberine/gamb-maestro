param(
  [ValidateSet("status","update","skills","doctor","rollback")]
  [string]$Command = "status"
)

$ErrorActionPreference = "Stop"
$HomeDir = Join-Path $HOME ".gamb-maestro"
$StateFile = Join-Path $HomeDir "state\install.json"
$BaseUrl = "https://gamberine.github.io/gamb-maestro"

function Read-State {
  if (!(Test-Path $StateFile)) { throw "Gamb Maestro nao instalado. Execute: irm $BaseUrl/install.ps1 | iex" }
  Get-Content $StateFile -Raw | ConvertFrom-Json
}

switch ($Command) {
  "status" {
    $s=Read-State
    Write-Host "[GAMB-MAESTRO] $($s.version) / $($s.revision)"
    Write-Host "[GAMB-MAESTRO] Instalado em: $($s.installedAt)"
    Write-Host "[GAMB-MAESTRO] Current: $(Join-Path $HomeDir 'current')"
  }
  "skills" {
    $registry=Join-Path $HomeDir "current\gamb-skills\registry.json"
    if(!(Test-Path $registry)){throw "Registry nao encontrado."}
    $r=Get-Content $registry -Raw | ConvertFrom-Json
    $r.skills | Sort-Object name | ForEach-Object { "{0,-30} {1,-12} {2}" -f $_.name,$_.status,$_.version }
  }
  "update" {
    $script=(Invoke-RestMethod "$BaseUrl/install.ps1")
    Invoke-Expression $script
  }
  "doctor" {
    $s=Read-State
    $errors=@()
    if(!(Test-Path (Join-Path $HomeDir "current\gamb-skills\gamb-maestro\SKILL.md"))){$errors+="Master ausente"}
    if(!(Test-Path (Join-Path $HomeDir "current\gamb-skills\registry.json"))){$errors+="Registry ausente"}
    if($errors.Count -eq 0){Write-Host "[GAMB-MAESTRO] Doctor: OK"}else{$errors | ForEach-Object {Write-Host "[GAMB-MAESTRO] ERRO: $_"}; exit 1}
  }
  "rollback" {
    $s=Read-State
    if(!$s.previousVersion){throw "Nao ha versao anterior registrada para rollback."}
    $previous=Join-Path $HomeDir ("versions\"+$s.previousVersion)
    if(!(Test-Path $previous)){throw "Versao anterior nao encontrada: $($s.previousVersion)"}
    $current=Join-Path $HomeDir "current"
    if(Test-Path $current){Remove-Item $current -Recurse -Force}
    Copy-Item $previous $current -Recurse -Force
    $old=$s.version
    $s.version=$s.previousVersion
    $s.previousVersion=$old
    $s.rolledBackAt=(Get-Date).ToString("o")
    $s | ConvertTo-Json -Depth 8 | Set-Content $StateFile -Encoding UTF8
    Write-Host "[GAMB-MAESTRO] Rollback concluido: $old -> $($s.version)"
  }
}
