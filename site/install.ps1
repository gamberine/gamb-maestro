$ErrorActionPreference = "Stop"

$BaseUrl = "https://gamberine.github.io/gamb-maestro"
$HomeDir = Join-Path $HOME ".gamb-maestro"
$VersionsDir = Join-Path $HomeDir "versions"
$BackupsDir = Join-Path $HomeDir "backups"
$StateDir = Join-Path $HomeDir "state"
$BinDir = Join-Path $HomeDir "bin"
$CurrentDir = Join-Path $HomeDir "current"
$StateFile = Join-Path $StateDir "install.json"

function Say([string]$Message) {
  Write-Host "[GAMB-MAESTRO] $Message"
}

function Set-GambBlock([string]$Path,[string]$Body,[string]$MarkerStart,[string]$MarkerEnd,[string]$ClientId) {
  $parent = Split-Path $Path -Parent
  New-Item -ItemType Directory -Force -Path $parent | Out-Null

  $existing = ""
  if(Test-Path $Path) {
    $existing = Get-Content $Path -Raw
    $backupDir = Join-Path $BackupsDir ("client-" + $ClientId)
    New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
    Copy-Item $Path (Join-Path $backupDir ((Get-Date -Format "yyyyMMddHHmmss") + "-" + (Split-Path $Path -Leaf))) -Force
  }

  $block = $MarkerStart + [Environment]::NewLine + $Body.Trim() + [Environment]::NewLine + $MarkerEnd
  $escapedStart = [regex]::Escape($MarkerStart)
  $escapedEnd = [regex]::Escape($MarkerEnd)
  $pattern = "(?s)" + $escapedStart + ".*?" + $escapedEnd

  if($existing -match $pattern) {
    $updated = [regex]::Replace($existing,$pattern,[System.Text.RegularExpressions.MatchEvaluator]{ param($m) $block })
  } elseif([string]::IsNullOrWhiteSpace($existing)) {
    $updated = $block + [Environment]::NewLine
  } else {
    $updated = $existing.TrimEnd() + [Environment]::NewLine + [Environment]::NewLine + $block + [Environment]::NewLine
  }

  Set-Content -Path $Path -Value $updated -Encoding UTF8
}

Say "Consultando canal stable..."
$channel = Invoke-RestMethod "$BaseUrl/channel.json" -TimeoutSec 30
$version = [string]$channel.version
$revision = [string]$channel.revision

New-Item -ItemType Directory -Force -Path $VersionsDir,$BackupsDir,$StateDir,$BinDir | Out-Null

$previousVersion = $null
if(Test-Path $StateFile) {
  try { $previousVersion = [string](Get-Content $StateFile -Raw | ConvertFrom-Json).version } catch {}
}

$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("gamb-maestro-" + [guid]::NewGuid().ToString("N"))
$zipPath = Join-Path $tempRoot "gamb-maestro-global.zip"
$extractDir = Join-Path $tempRoot "extract"
New-Item -ItemType Directory -Force -Path $tempRoot,$extractDir | Out-Null

try {
  Say "Baixando pacote $version..."
  Invoke-WebRequest -UseBasicParsing -Uri $channel.artifact_url -OutFile $zipPath -TimeoutSec 120

  $actualHash = (Get-FileHash $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
  $expectedHash = ([string]$channel.sha256).ToLowerInvariant()
  if($actualHash -ne $expectedHash) {
    throw "SHA-256 invalido. Esperado $expectedHash; recebido $actualHash."
  }

  Expand-Archive -Path $zipPath -DestinationPath $extractDir -Force

  $versionDir = Join-Path $VersionsDir $version
  if(Test-Path $versionDir) {
    $replaceBackup = Join-Path $BackupsDir ("version-" + $version + "-" + (Get-Date -Format "yyyyMMddHHmmss"))
    Move-Item $versionDir $replaceBackup -Force
  }
  Move-Item $extractDir $versionDir -Force

  if(Test-Path $CurrentDir) { Remove-Item $CurrentDir -Recurse -Force }
  Copy-Item $versionDir $CurrentDir -Recurse -Force

  $globalDir = Join-Path $CurrentDir "global"
  $bootstrap = Get-Content (Join-Path $globalDir "bootstrap.md") -Raw
  $clients = Get-Content (Join-Path $globalDir "clients.json") -Raw | ConvertFrom-Json

  foreach($client in $clients.clients) {
    $instructionPath = Join-Path $HOME (($client.instruction_path -replace "/","\"))
    Set-GambBlock -Path $instructionPath -Body $bootstrap -MarkerStart $clients.marker_start -MarkerEnd $clients.marker_end -ClientId $client.id
    Say ("Bootstrap global: " + $client.id)

    if($client.install_skills -eq $true) {
      $skillsDest = Join-Path $HOME (($client.skill_path -replace "/","\"))
      New-Item -ItemType Directory -Force -Path $skillsDest | Out-Null
      $skillsSource = Join-Path $CurrentDir "gamb-skills"
      Get-ChildItem $skillsSource -Directory | ForEach-Object {
        $dst = Join-Path $skillsDest $_.Name
        if(Test-Path $dst) {
          $skillBackupRoot = Join-Path $BackupsDir ("skills-" + (Get-Date -Format "yyyyMMddHHmmss"))
          New-Item -ItemType Directory -Force -Path $skillBackupRoot | Out-Null
          Copy-Item $dst (Join-Path $skillBackupRoot $_.Name) -Recurse -Force
          Remove-Item $dst -Recurse -Force
        }
        Copy-Item $_.FullName $dst -Recurse -Force
      }
    }
  }

  Copy-Item (Join-Path $globalDir "bin\gamb.ps1") (Join-Path $BinDir "gamb.ps1") -Force
  Copy-Item (Join-Path $globalDir "bin\check-update.ps1") (Join-Path $BinDir "check-update.ps1") -Force

  $cmd = '@echo off' + [Environment]::NewLine +
         'powershell -NoProfile -ExecutionPolicy Bypass -File "%USERPROFILE%\.gamb-maestro\bin\gamb.ps1" %*'
  Set-Content (Join-Path $BinDir "gamb.cmd") $cmd -Encoding ASCII

  $userPath = [Environment]::GetEnvironmentVariable("Path","User")
  $parts = @($userPath -split ";" | Where-Object { $_ })
  if($parts -notcontains $BinDir) {
    $newPath = (($parts + $BinDir) -join ";")
    [Environment]::SetEnvironmentVariable("Path",$newPath,"User")
  }
  if(($env:Path -split ";") -notcontains $BinDir) { $env:Path += ";" + $BinDir }

  $state = [ordered]@{
    ecosystem = "gamb-maestro"
    version = $version
    revision = $revision
    previousVersion = $(if($previousVersion -and $previousVersion -ne $version){$previousVersion}else{$null})
    installedAt = (Get-Date).ToString("o")
    home = $HomeDir
    channel = $channel.channel
    installer = "$BaseUrl/install.ps1"
    artifact = $channel.artifact_url
    sha256 = $expectedHash
    workspaceMutation = $false
  }
  $state | ConvertTo-Json -Depth 8 | Set-Content $StateFile -Encoding UTF8

  Say "Instalacao global concluida: $version / $revision"
  Say "Home: $HomeDir"
  Say "Nenhum workspace foi alterado."
  Say "Comandos: gamb status | gamb skills | gamb doctor | gamb update | gamb rollback"
}
finally {
  if(Test-Path $tempRoot) { Remove-Item $tempRoot -Recurse -Force -ErrorAction SilentlyContinue }
}
