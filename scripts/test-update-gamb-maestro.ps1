$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'GambMaestro.Update.psm1') -Force
$temp = Join-Path ([IO.Path]::GetTempPath()) "gamb-maestro-update-test-$([Guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Force -Path $temp | Out-Null
try {
  $artifact = Join-Path $temp 'artifact.zip'
  [IO.File]::WriteAllText($artifact, 'conteudo conhecido')
  $hash = (Get-FileHash -LiteralPath $artifact -Algorithm SHA256).Hash.ToLowerInvariant()
  $manifestPath = Join-Path $temp 'MANIFEST-SHA256.txt'
  "$hash  artifact.zip" | Set-Content -LiteralPath $manifestPath -Encoding ascii
  $manifest = Read-GambSha256Manifest -Path $manifestPath
  if ((Assert-GambArtifactHash -Path $artifact -Manifest $manifest) -ne $hash) { throw 'Teste de SHA-256 falhou.' }

  [IO.File]::WriteAllText($artifact, 'conteudo adulterado')
  $failed = $false
  try { Assert-GambArtifactHash -Path $artifact -Manifest $manifest | Out-Null } catch { $failed = $true }
  if (!$failed) { throw 'Hash divergente deveria ter sido rejeitado.' }

  $target = Join-Path $temp 'target'
  New-Item -ItemType Directory -Path $target | Out-Null
  'original' | Set-Content -LiteralPath (Join-Path $target 'state.txt')
  $backup = Join-Path $temp 'backup'
  $entry = Backup-GambPath -Target $target -BackupRoot $backup -Name 'target'
  Save-GambJsonAtomic -Path (Join-Path $backup 'rollback.json') -Value ([ordered]@{entries=@($entry)})
  'alterado' | Set-Content -LiteralPath (Join-Path $target 'state.txt')
  Restore-GambBackup -BackupRoot $backup
  if ((Get-Content -LiteralPath (Join-Path $target 'state.txt') -Raw).Trim() -ne 'original') { throw 'Teste de rollback falhou.' }

  $copy = Join-Path $temp 'copy.zip'
  Copy-GambReleaseFile -Source $artifact -Destination $copy
  if (!(Test-Path -LiteralPath $copy)) { throw 'Teste de download local falhou.' }

  $fixture = Join-Path $temp 'fixture'
  $skillsPayload = Join-Path $fixture 'skills'
  $skillSource = Join-Path $skillsPayload 'gamb-test-skill'
  New-Item -ItemType Directory -Force -Path $skillSource | Out-Null
  '{"skills":[{"name":"gamb-test-skill"}]}' | Set-Content -LiteralPath (Join-Path $skillsPayload 'registry.json') -Encoding UTF8
  'teste' | Set-Content -LiteralPath (Join-Path $skillSource 'SKILL.md')
  $skillsZip = Join-Path $fixture 'gamb-maestro-skills-1.0.1.zip'
  Compress-Archive -Path (Join-Path $skillsPayload '*') -DestinationPath $skillsZip

  $windowsPayload = Join-Path $fixture 'windows'
  New-Item -ItemType Directory -Force -Path (Join-Path $windowsPayload 'scripts'),(Join-Path $windowsPayload 'distribution') | Out-Null
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'check-gamb-maestro-update.ps1') -Destination (Join-Path $windowsPayload 'scripts')
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'update-gamb-maestro.ps1') -Destination (Join-Path $windowsPayload 'scripts')
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'GambMaestro.Update.psm1') -Destination (Join-Path $windowsPayload 'scripts')
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'GambMaestro.Editors.psm1') -Destination (Join-Path $windowsPayload 'scripts')
  'fixture' | Set-Content -LiteralPath (Join-Path $windowsPayload 'README.md')
  $windowsZip = Join-Path $fixture 'gamb-maestro-1.0.1-windows.zip'
  Compress-Archive -Path (Join-Path $windowsPayload '*') -DestinationPath $windowsZip

  $releaseManifest = Join-Path $fixture 'MANIFEST-SHA256.txt'
  @($skillsZip,$windowsZip) | ForEach-Object { "$((Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash.ToLowerInvariant())  $([IO.Path]::GetFileName($_))" } | Set-Content -LiteralPath $releaseManifest -Encoding ascii
  $channelPath = Join-Path $fixture 'channel.json'
  [ordered]@{
    version='1.0.1';publication_status='published';update_policy='notify-before-install';
    manifest=[ordered]@{artifact='MANIFEST-SHA256.txt';url=$releaseManifest};
    components=[ordered]@{
      skills=[ordered]@{version='1.0.1';artifact=[IO.Path]::GetFileName($skillsZip);url=$skillsZip};
      windows=[ordered]@{version='1.0.1';artifact=[IO.Path]::GetFileName($windowsZip);url=$windowsZip}
    }
  } | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $channelPath -Encoding UTF8
  $profile = Join-Path $fixture 'profile'
  $stateFile = Join-Path $profile '.gamb-maestro\install.json'
  $codexHome = Join-Path $profile '.codex'
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $stateFile) | Out-Null
  [ordered]@{version='1.0.0';components=[ordered]@{skills='1.0.0';windows='1.0.0'};codexHome=$codexHome} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $stateFile -Encoding UTF8
  & (Join-Path $PSScriptRoot 'update-gamb-maestro.ps1') -Component @('skills','windows') -Approve -StateFile $stateFile -ChannelFile $channelPath
  if (!(Test-Path -LiteralPath (Join-Path $codexHome 'skills\gamb-test-skill\SKILL.md'))) { throw 'Atualizacao seletiva de skills falhou.' }
  if (!(Test-Path -LiteralPath (Join-Path $profile '.gamb-maestro\runtime\README.md'))) { throw 'Atualizacao seletiva do runtime Windows falhou.' }
  $updatedState = Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
  if ($updatedState.components.skills -ne '1.0.1' -or $updatedState.components.windows -ne '1.0.1') { throw 'Estado por componente nao foi atualizado.' }
  Write-Host '[GAMB-MAESTRO] Testes standalone de update aprovados.'
}
finally {
  if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force }
}
