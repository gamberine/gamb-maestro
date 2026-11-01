param([string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path)
$ErrorActionPreference = "Stop"
Push-Location -LiteralPath $RepoRoot
try {
  & node (Join-Path $PSScriptRoot "package-distribution.mjs")
  if ($LASTEXITCODE -ne 0) { throw "Empacotamento falhou." }
} finally { Pop-Location }
