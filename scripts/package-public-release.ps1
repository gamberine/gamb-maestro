param([string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path)
$ErrorActionPreference = "Stop"
$packageManifest = Get-Content -LiteralPath (Join-Path $RepoRoot "package.json") -Raw | ConvertFrom-Json
$version = [string]$packageManifest.version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw "Versao invalida no package.json: $version" }
$output = Join-Path $RepoRoot "outputs"
$stage = Join-Path $output "gamb-maestro-$version-windows"
if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $stage | Out-Null
$items = @("gamb-skills", "distribution", "scripts", "INSTALL.md", "README.md", "SECURITY.md")
foreach ($item in $items) { Copy-Item -LiteralPath (Join-Path $RepoRoot $item) -Destination $stage -Recurse -Force }
$vsix = Join-Path $output "gamb-maestro-vscode-$version.vsix"
if (Test-Path -LiteralPath $vsix) { Copy-Item -LiteralPath $vsix -Destination $stage }
Copy-Item -LiteralPath (Join-Path $stage "scripts\install-gamb-maestro.ps1") -Destination (Join-Path $stage "install.ps1")
$zip = Join-Path $output "gamb-maestro-$version-windows.zip"
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }
Compress-Archive -Path (Join-Path $stage "*") -DestinationPath $zip -CompressionLevel Optimal
$skillsZip = Join-Path $output "gamb-maestro-skills-$version.zip"
if (Test-Path -LiteralPath $skillsZip) { Remove-Item -LiteralPath $skillsZip -Force }
Compress-Archive -Path (Join-Path $RepoRoot "gamb-skills\*") -DestinationPath $skillsZip -CompressionLevel Optimal
$artifacts = Get-ChildItem -LiteralPath $output -File | Where-Object { $_.Name -in @("gamb-maestro-$version-windows.zip", "gamb-maestro-skills-$version.zip", "gamb-maestro-vscode-$version.vsix") }
$manifest = $artifacts | Sort-Object Name | ForEach-Object { "$((Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLower())  $($_.Name)" }
$manifest | Set-Content -LiteralPath (Join-Path $output "MANIFEST-SHA256.txt") -Encoding ascii
Write-Host "[GAMB-MAESTRO] Pacotes $version criados em $output"
