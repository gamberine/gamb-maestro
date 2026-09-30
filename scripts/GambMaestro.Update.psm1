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

Export-ModuleMember -Function Copy-GambReleaseFile,Read-GambSha256Manifest,Assert-GambArtifactHash,Save-GambJsonAtomic,Backup-GambPath,Restore-GambBackup
