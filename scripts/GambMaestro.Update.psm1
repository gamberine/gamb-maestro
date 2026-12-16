Set-StrictMode -Version Latest

function Copy-GambReleaseFile {
  param([Parameter(Mandatory)][string]$Source, [Parameter(Mandatory)][string]$Destination)
  $parent = Split-Path -Parent $Destination
  if ($parent) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
  if ($Source -match '^https?://') {
    Invoke-WebRequest -Uri $Source -OutFile $Destination -TimeoutSec 60
  }
  elseif ($Source -match '^file://') {
    Copy-Item -LiteralPath ([Uri]$Source).LocalPath -Destination $Destination -Force
  }
  else {
    Copy-Item -LiteralPath $Source -Destination $Destination -Force
  }
}

function Read-GambSha256Manifest {
  param([Parameter(Mandatory)][string]$Path)
  $entries = @{}
  foreach ($line in Get-Content -LiteralPath $Path) {
    if (-not $line.Trim()) { continue }
    if ($line -notmatch '^([a-fA-F0-9]{64})\s{2,}(.+)$') { throw "Linha invalida no manifesto SHA-256: $line" }
    $name = [IO.Path]::GetFileName($Matches[2].Trim())
    if ($entries.ContainsKey($name)) { throw "Artefato duplicado no manifesto: $name" }
    $entries[$name] = $Matches[1].ToLowerInvariant()
  }
  if ($entries.Count -eq 0) { throw "Manifesto SHA-256 vazio." }
  return $entries
}

function Assert-GambArtifactHash {
  param([Parameter(Mandatory)][string]$Path, [Parameter(Mandatory)][hashtable]$Manifest)
  $name = [IO.Path]::GetFileName($Path)
  if (-not $Manifest.ContainsKey($name)) { throw "SHA-256 obrigatorio ausente para $name." }
  $actual = (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actual -ne $Manifest[$name]) { throw "SHA-256 divergente para $name." }
  return $actual
}

function Save-GambJsonAtomic {
  param([Parameter(Mandatory)][string]$Path, [Parameter(Mandatory)]$Value)
  $parent = Split-Path -Parent $Path
  if ($parent) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
  $temporary = "$Path.tmp.$([Guid]::NewGuid().ToString('N'))"
  $Value | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $temporary -Encoding UTF8
  Move-Item -LiteralPath $temporary -Destination $Path -Force
}

function Backup-GambPath {
  param([Parameter(Mandatory)][string]$Target, [Parameter(Mandatory)][string]$BackupRoot, [Parameter(Mandatory)][string]$Name)
  $backupPath = Join-Path $BackupRoot $Name
  $exists = Test-Path -LiteralPath $Target
  if ($exists) {
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $backupPath) | Out-Null
    Copy-Item -LiteralPath $Target -Destination $backupPath -Recurse -Force
  }
  return [ordered]@{target=$Target;backup=$backupPath;existed=$exists}
}

function Restore-GambBackup {
  param([Parameter(Mandatory)][string]$BackupRoot)
  $manifestPath = Join-Path $BackupRoot 'rollback.json'
  if (!(Test-Path -LiteralPath $manifestPath)) { throw "Manifesto de rollback nao encontrado: $manifestPath" }
  $rollback = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
  foreach ($entry in @($rollback.entries)) {
    if (Test-Path -LiteralPath $entry.target) { Remove-Item -LiteralPath $entry.target -Recurse -Force }
    if ([bool]$entry.existed) {
      New-Item -ItemType Directory -Force -Path (Split-Path -Parent $entry.target) | Out-Null
      Copy-Item -LiteralPath $entry.backup -Destination $entry.target -Recurse -Force
    }
  }
}

function Get-GambReleaseChannel([string]$Url) {
  try { return Invoke-RestMethod -Uri $Url -TimeoutSec 30 }
  catch {
    if ($Url -ne 'https://github.com/gamberine/gamb-maestro/releases/latest/download/channel-stable.json' -or [int]$_.Exception.Response.StatusCode -ne 404) { throw }
    return Invoke-RestMethod -Uri 'https://raw.githubusercontent.com/gamberine/gamb-maestro/main/distribution/github-stable.json' -TimeoutSec 30
  }
}

function Restore-GambLocalEdits([string]$Previous, [string]$Target, [string]$SkillName, $Hashes) {
  if (!$Hashes -or !$Previous -or !(Test-Path -LiteralPath $Previous)) { return }
  foreach ($file in Get-ChildItem -LiteralPath $Previous -Recurse -File -Force) {
    if ($file.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Link local exige revisao: $($file.FullName)" }
    $relative = $file.FullName.Substring($Previous.Length + 1).Replace('\','/')
    $known = $Hashes.PSObject.Properties["$SkillName/$relative"]
    $digest = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
    if ($known -and $known.Value -contains $digest) { continue }
    $destination = Join-Path $Target $relative
    if ((Test-Path -LiteralPath $destination -PathType Leaf) -and (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash -eq $digest) { continue }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $destination) | Out-Null
    Copy-Item -LiteralPath $file.FullName -Destination $destination -Force
    Write-Warning "Alteracao local preservada: $SkillName/$relative"
  }
}

Export-ModuleMember -Function Restore-GambLocalEdits,Get-GambReleaseChannel,Copy-GambReleaseFile,Read-GambSha256Manifest,Assert-GambArtifactHash,Save-GambJsonAtomic,Backup-GambPath,Restore-GambBackup
