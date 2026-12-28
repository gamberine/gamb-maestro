# Detect only known local editor executables. Never execute a discovered shell wrapper.
function Get-GambEditorDefinitions {
  @(
    @{Id='stable'; Name='VS Code'; Directories=@('Microsoft VS Code'); Exe='Code.exe'; Wrapper='code.cmd'; Application=@('code'); Data='Code'; Extensions='.vscode/extensions'; Supported=$true; Recommended=$true},
    @{Id='insiders'; Name='VS Code Insiders'; Directories=@('Microsoft VS Code Insiders','Microsoft VS Code - Insiders'); Exe='Code - Insiders.exe'; Wrapper='code-insiders.cmd'; Application=@('code-insiders'); Data='Code - Insiders'; Extensions='.vscode-insiders/extensions'; Supported=$true; Recommended=$false},
    @{Id='antigravity'; Name='Antigravity IDE'; Directories=@('Antigravity IDE','Antigravity','Google Antigravity'); Exe='Antigravity IDE.exe'; Wrapper='antigravity-ide.cmd'; Application=@('antigravity-ide','antigravity'); Data='Antigravity IDE'; Extensions='.antigravity-ide/extensions'; Supported=$true; Recommended=$true},
    @{Id='antigravity-alt'; Name='Antigravity IDE'; Directories=@('Antigravity','Google Antigravity','Antigravity IDE'); Exe='Antigravity.exe'; Wrapper='antigravity.cmd'; Application=@('antigravity','antigravity-ide'); Data='Antigravity'; Extensions='.antigravity/extensions'; Supported=$true; Recommended=$true},
    @{Id='cursor'; Name='Cursor'; Directories=@('Cursor','cursor'); Exe='Cursor.exe'; Wrapper='cursor.cmd'; Application=@('cursor'); Supported=$false; Recommended=$false},
    @{Id='vscodium'; Name='VSCodium'; Directories=@('VSCodium'); Exe='VSCodium.exe'; Wrapper='codium.cmd'; Application=@('codium'); Supported=$false; Recommended=$false},
    @{Id='windsurf'; Name='Windsurf'; Directories=@('Windsurf'); Exe='Windsurf.exe'; Wrapper='windsurf.cmd'; Application=@('windsurf'); Supported=$false; Recommended=$false},
    @{Id='sublime'; Name='Sublime Text'; Directories=@('Sublime Text','Sublime Text 3'); Exe='sublime_text.exe'; Wrapper='subl.exe'; Supported=$false; Recommended=$false},
    @{Id='notepadpp'; Name='Notepad++'; Directories=@('Notepad++'); Exe='notepad++.exe'; Wrapper='notepad++.exe'; Supported=$false; Recommended=$false}
  )
}
function Get-GambProperty($Object, [string]$Name) {
  if ($null -ne $Object -and $Object.PSObject.Properties[$Name]) { return $Object.$Name }
}
function Read-GambEditorJson([string]$Path) {
  if (Test-Path -LiteralPath $Path -PathType Leaf) { return Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json }
}
# Current VS Code releases on Windows may put resources under a versioned
# subdirectory. The official wrapper identifies the active CLI, not a stale
# resources directory from a prior update. Read its fixed grammar only; never run it.
function Resolve-GambEditorCli([string]$Folder,$Definition) {
  $wrapper = Join-Path $Folder "bin/$($Definition.Wrapper)"
  if (Test-Path -LiteralPath $wrapper -PathType Leaf) {
    $text = Get-Content -LiteralPath $wrapper -Raw -Encoding UTF8
    $exePattern = '(?i)"%~dp0\.\.\\' + [regex]::Escape($Definition.Exe) + '"'
    $cliPattern = '(?i)"%~dp0\.\.\\((?:[a-z0-9][a-z0-9._-]{0,63}\\)?resources\\app\\out\\cli\.js)"'
    if ($text -notmatch $exePattern -or $text -notmatch $cliPattern) { throw 'Formato do CLI oficial nao reconhecido' }
    $relative = $Matches[1] -replace '\\','/'
    $cli = Join-Path $Folder $relative
  } else {
    # A portable distribution can expose the conventional layout without PATH or wrapper.
    $cli = Join-Path $Folder 'resources/app/out/cli.js'
  }
  if (!(Test-Path -LiteralPath $cli -PathType Leaf)) { throw 'CLI oficial ausente' }
  return $cli
}
function Get-GambRegisteredLocations($Definition) {
  $locations = @()
  foreach ($hive in @('HKCU:','HKLM:')) {
    foreach ($prefix in @('SOFTWARE\Microsoft\Windows\CurrentVersion','SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion')) {
      $app = Join-Path $hive "$prefix\App Paths\$($Definition.Exe)"
      if (Test-Path -LiteralPath $app -ErrorAction SilentlyContinue) {
        try { $value = (Get-Item -LiteralPath $app).GetValue(''); if ($value) { $locations += Split-Path -Parent ([string]$value).Trim('"') } } catch { }
      }
      $uninstall = Join-Path $hive "$prefix\Uninstall"
      foreach ($entry in @(Get-ItemProperty -Path "$uninstall\*" -ErrorAction SilentlyContinue)) {
        $location = [string](Get-GambProperty $entry 'InstallLocation')
        if ($location -and (Test-Path -LiteralPath (Join-Path $location.Trim('"') $Definition.Exe) -PathType Leaf -ErrorAction SilentlyContinue)) { $locations += $location.Trim('"') }
        $icon = [string](Get-GambProperty $entry 'DisplayIcon')
        if ($icon -match ('(?i)^"?(.+\\' + [regex]::Escape($Definition.Exe) + ')"?(?:,\d+)?$')) { $locations += Split-Path -Parent $Matches[1] }
      }
    }
  }
  return $locations
}

function Get-GambEditorInventory {
  [CmdletBinding()]
  param(
    [string]$ProfileRoot = $env:USERPROFILE,
    [string]$IsolatedRoot,
    [string[]]$EditorPath = @(),
    [switch]$OnlyPaths
  )
  if (!$ProfileRoot) { throw 'Perfil de usuario indisponivel.' }
  $inventory = @()
  $seen = @{}
  $destinations = @{}
  foreach ($definition in Get-GambEditorDefinitions) {
    $candidates = @($EditorPath)
    if (!$OnlyPaths) {
      foreach ($command in @(Get-Command $definition.Wrapper -All -CommandType Application -ErrorAction SilentlyContinue)) {
        if (!$command.Source) { continue }
        $parent = Split-Path -Parent $command.Source
        $candidates += $parent
        if ((Split-Path -Leaf $parent) -eq 'bin') { $candidates += Split-Path -Parent $parent }
      }
      foreach ($directory in $definition.Directories) {
        foreach ($base in @($(if ($env:LOCALAPPDATA) { Join-Path $env:LOCALAPPDATA 'Programs' }),$env:ProgramFiles,[Environment]::GetEnvironmentVariable("ProgramFiles(x86)"),$env:ProgramW6432) | Where-Object { $_ }) {
          $candidates += Join-Path $base $directory
        }
      }
      if ($env:OS -eq 'Windows_NT') { $candidates += @(Get-GambRegisteredLocations $definition) }
    }
    foreach ($candidate in @($candidates | Where-Object { $_ } | Select-Object -Unique)) {
      try {
        $folder = if (Test-Path -LiteralPath $candidate -PathType Leaf) { Split-Path -Parent $candidate } else { $candidate }
        $exe = Join-Path $folder $definition.Exe
        if (!(Test-Path -LiteralPath $exe -PathType Leaf)) { continue }
        $exe = [IO.Path]::GetFullPath((Resolve-Path -LiteralPath $exe).Path)
        if ($seen.ContainsKey($exe)) { continue }
        $seen[$exe] = $true
        $folder = Split-Path -Parent $exe
        $entry = [pscustomobject]@{
          Id=$definition.Id; Name=$definition.Name; Path=$folder; Exe=$exe; Cli=$null
          Version='desconhecida'; ApiVersion=$null; Compatible=$false; Recommended=$definition.Recommended
          Status='Detectado, nao homologado'; Data=$null; Extensions=$null; Profiles=@(''); Portable=$false
        }
        try {
          $app = Join-Path $folder 'resources/app'
          if ($definition.Supported) {
            $entry.Cli = Resolve-GambEditorCli $folder $definition
            $app = Split-Path -Parent (Split-Path -Parent $entry.Cli)
          }
          $product = Read-GambEditorJson (Join-Path $app 'product.json')
          $package = Read-GambEditorJson (Join-Path $app 'package.json')
          $api = [string](Get-GambProperty $product 'vscodeVersion')
          if (!$api) { $api = [string](Get-GambProperty $package 'version') }
          $version = [string](Get-GambProperty $product 'version')
          if (!$version) { $version = $api }
          if (!$version) { $version = [string](Get-GambProperty (Get-Item -LiteralPath $exe).VersionInfo 'ProductVersion') }
          if ($version) { $entry.Version = $version }
          $entry.ApiVersion = $api
          if (!$definition.Supported) { $inventory += $entry; continue }
          $application = [string](Get-GambProperty $product 'applicationName')
          if (!$application -or $definition.Application -notcontains $application) { throw 'Identidade do produto nao reconhecida' }
          # Stable and Insiders expose the API version. Antigravity's marketing
          # version can differ; the official CLI validates API compatibility at install.
          if ($definition.Id -in @('stable','insiders')) {
            if ($api -notmatch '^(\d+\.\d+\.\d+)(?:[-+].*)?$') { throw 'Versao da API nao confirmada' }
            if ([version]$Matches[1] -lt [version]'1.100.0' -or [version]$Matches[1] -ge [version]'2.0.0') { throw 'API fora da faixa compativel (>=1.100.0, <2.0.0)' }
          }
          $portable = Join-Path $folder 'data'
          $entry.Portable = Test-Path -LiteralPath $portable -PathType Container
          if ($IsolatedRoot) {
            # Never use a portable host in an isolated test: its data/ overrides CLI
            # arguments and could write into the real portable profile.
            if ($entry.Portable) { throw 'Perfil portatil nao permitido em teste isolado' }
            $entry.Data = Join-Path $IsolatedRoot "AppData/Roaming/$($definition.Data)"
            $entry.Extensions = Join-Path $IsolatedRoot $definition.Extensions
          } elseif ($entry.Portable) {
            $entry.Data = Join-Path $portable 'user-data'
            $entry.Extensions = Join-Path $portable 'extensions'
          } else {
            $roaming = if ($env:APPDATA) { $env:APPDATA } else { Join-Path $ProfileRoot 'AppData/Roaming' }
            $entry.Data = Join-Path $roaming $definition.Data
            $entry.Extensions = Join-Path $ProfileRoot $definition.Extensions
          }
          $storage = Read-GambEditorJson (Join-Path $entry.Data 'User/globalStorage/storage.json')
          $entry.Profiles = @(@('') + @(Get-GambProperty $storage 'userDataProfiles' | ForEach-Object { [string](Get-GambProperty $_ 'name') } | Where-Object { $_ }) | Select-Object -Unique)
          $key = ([IO.Path]::GetFullPath($entry.Data) + '|' + [IO.Path]::GetFullPath($entry.Extensions))
          if ($destinations.ContainsKey($key)) { throw 'Mesmo perfil de outra instalacao detectada; nao sera instalado duas vezes' }
          $destinations[$key] = $true
          $entry.Compatible = $true
          $entry.Status = if ($definition.Id -like 'antigravity*') { 'CLI reconhecido; API confirmada ao instalar' } else { 'Compativel' }
        } catch {
          $entry.Status = "Nao selecionavel: $($_.Exception.Message)"
        }
        $inventory += $entry
      } catch { }
    }
    if (!($inventory | Where-Object Id -eq $definition.Id)) {
      # Alternate Antigravity layouts share the same editor label.
      if ($definition.Id -eq 'antigravity-alt') { continue }
      $inventory += [pscustomobject]@{Id=$definition.Id; Name=$definition.Name; Path='-'; Exe=$null; Cli=$null; Version='-'; ApiVersion=$null; Compatible=$false; Recommended=$definition.Recommended; Status='Nao localizado'; Data=$null; Extensions=$null; Profiles=@(); Portable=$false}
    }
  }
  return @($inventory | Where-Object {
    $entry = $_
    $entry.Exe -or !($inventory | Where-Object { $_.Name -eq $entry.Name -and $_.Exe })
  })
}

function Select-GambEditors {
  param([object[]]$Inventory, [string[]]$EditorId=@(), [switch]$Interactive, [string[]]$EditorPath=@())
  $available = @($Inventory | Where-Object Compatible)
  Write-Host ''
  Write-Host 'Editores detectados / compatibilidade:'
  $Inventory | Select-Object Name,Version,Path,Status,@{n='Recomendado';e={if ($_.Recommended) {'Sim'} else {'Nao'}}} | Format-List | Out-Host
  if (!$available.Count -and $Interactive -and !$EditorId.Count) {
    $custom = (Read-Host 'Nenhum editor compativel. Informe a pasta do editor portatil/personalizado ou Enter para cancelar').Trim()
    if ($custom) { $paths = @($EditorPath) + @($custom.Trim('"')); return Select-GambEditors -Inventory @(Get-GambEditorInventory -EditorPath $paths) -Interactive -EditorPath $paths }
  }
  if (!$available.Count) { throw 'Nenhum editor compativel. Prefira VS Code (Stable/Insiders) ou Antigravity IDE. Para instalacao personalizada informe -EditorPath. Nenhum arquivo alterado.' }
  if ($EditorId.Count) {
    $selected = @($available | Where-Object { $EditorId -contains $_.Id })
    foreach ($id in $EditorId) { if (!($selected | Where-Object Id -eq $id)) { throw "Editor solicitado nao disponivel: $id" } }
    return $selected
  }
  if (!$Interactive) { return $available }
  for ($i=0; $i -lt $available.Count; $i++) { Write-Host "[$($i+1)] $($available[$i].Name) - $($available[$i].Path)" }
  Write-Host '[T] Todos os compativeis (padrao) | [P] Localizar outro editor | [C] Cancelar'
  $answer = (Read-Host 'Selecione numeros separados por virgula, T, P ou C').Trim()
  if (!$answer -or $answer -eq 'T') { return $available }
  if ($answer -eq 'P') {
    $path = (Read-Host 'Informe a pasta do editor portatil/personalizado').Trim()
    $paths = @($EditorPath) + @($path.Trim('"'))
    return Select-GambEditors -Inventory @(Get-GambEditorInventory -EditorPath $paths) -Interactive -EditorPath $paths
  }
  if ($answer -eq 'C') { throw 'Instalacao cancelada. Nenhum arquivo alterado.' }
  $selected = @()
  foreach ($part in $answer.Split(',')) {
    $index=0
    if (![int]::TryParse($part.Trim(), [ref]$index) -or $index -lt 1 -or $index -gt $available.Count) { throw 'Selecao invalida. Nenhum arquivo alterado.' }
    $item = $available[$index-1]
    if ($selected.Exe -notcontains $item.Exe) { $selected += $item }
  }
  return $selected
}

function Assert-GambEditorTargets($Editors) {
  foreach ($editor in $Editors) {
    if (!$editor.Compatible -or !$editor.Exe -or !$editor.Cli) { throw 'Editor nao validado.' }
    foreach ($root in @($editor.Extensions,$editor.Data)) {
      $cursor = [IO.Path]::GetFullPath($root)
      while ($cursor) {
        if ((Test-Path -LiteralPath $cursor) -and ((Get-Item -LiteralPath $cursor -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Link ou junction bloqueado: $cursor" }
        $parent = Split-Path -Parent $cursor
        if (!$parent -or $parent -eq $cursor) { break }
        $cursor = $parent
      }
    }
  }
}

function Assert-GambEditorsClosed($Editors) {
  foreach ($editor in $Editors) {
    $running = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $editor.Exe })
    if ($running.Count) { throw "Feche $($editor.Name) para instalar com seguranca. Nenhum editor sera fechado automaticamente." }
  }
}
function Invoke-GambEditor($Editor, [string[]]$CliArguments) {
  $info = New-Object System.Diagnostics.ProcessStartInfo
  $info.FileName = $Editor.Exe
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $info.EnvironmentVariables['ELECTRON_RUN_AS_NODE'] = '1'
  $info.EnvironmentVariables['VSCODE_DEV'] = ''
  $allArguments = @($Editor.Cli,'--user-data-dir',$Editor.Data,'--extensions-dir',$Editor.Extensions) + $CliArguments
  $info.Arguments = ($allArguments | ForEach-Object {
    $quoted = [regex]::Replace([string]$_, '(\\*)"', '$1$1\"')
    '"' + [regex]::Replace($quoted, '(\\+)$', '$1$1') + '"'
  }) -join ' '
  $process = New-Object System.Diagnostics.Process
  $process.StartInfo = $info
  try {
    Write-Host "[CLI] $($Editor.Name): $($CliArguments[0])"
    for ($attempt = 1; $attempt -le 2; $attempt++) {
    [void]$process.Start()
    $stdout = $process.StandardOutput.ReadToEndAsync()
    $stderr = $process.StandardError.ReadToEndAsync()
    if (!$process.WaitForExit(120000)) { $process.Kill(); throw 'CLI excedeu o prazo de dois minutos.' }
    $outputText = $stdout.GetAwaiter().GetResult()
    $errorText = $stderr.GetAwaiter().GetResult()
    if ($process.ExitCode -eq 134 -and $attempt -eq 1) {
      Write-Warning "Falha nativa ao encerrar o CLI de $($Editor.Name). Uma unica retentativa da operacao local idempotente."
      $process.Dispose()
      $process = New-Object System.Diagnostics.Process
      $process.StartInfo = $info
      continue
    }
    if ($process.ExitCode -ne 0) { throw "CLI de $($Editor.Name) falhou, codigo $($process.ExitCode). $errorText" }
    return @($outputText -split '\r?\n' | Where-Object { $_ } | ForEach-Object { $_.Trim() })
    }
  } finally { $process.Dispose() }
}

function Assert-GambEditorVersions($Editors, [string]$Version) {
  foreach ($editor in $Editors) {
    foreach ($profile in $editor.Profiles) {
      $profileArgs = if ($profile) { @('--profile',$profile) } else { @() }
      $list = @(Invoke-GambEditor $editor (@('--list-extensions','--show-versions') + $profileArgs))
      foreach ($line in $list) {
        if ($line -match '^gamberine\.gamb-maestro-vscode@(\d+\.\d+\.\d+)(?:[-+].*)?$' -and [version]$Matches[1] -gt [version]$Version) {
          throw "Extensao mais nova instalada em $($editor.Name). Rebaixamento bloqueado."
        }
      }
    }
  }
}

function Get-GambEditorBackupTargets($Editor,[string]$Version) {
  $targets = @(
    (Join-Path $Editor.Extensions 'extensions.json'),
    (Join-Path $Editor.Extensions '.obsolete'),
    (Join-Path $Editor.Extensions "gamberine.gamb-maestro-vscode-$Version"),
    (Join-Path $Editor.Data 'User/extensions.json')
  )
  if (Test-Path -LiteralPath $Editor.Extensions) {
    $targets += @(Get-ChildItem -LiteralPath $Editor.Extensions -Directory | Where-Object { $_.Name -match '^gamberine\.gamb-maestro-vscode-\d+\.\d+\.\d+(?:-[A-Za-z0-9-]+)?$' } | ForEach-Object FullName)
  }
  $profiles = Join-Path $Editor.Data 'User/profiles'
  if (Test-Path -LiteralPath $profiles) {
    # Existing profile names only: inspect each immediate child and never recurse through links.
    foreach ($directory in Get-ChildItem -LiteralPath $profiles -Directory) {
      if ($directory.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Link ou junction bloqueado: $($directory.FullName)" }
      $targets += Join-Path $directory.FullName 'extensions.json'
    }
  }
  foreach ($target in @($targets | Select-Object -Unique)) {
    $cursor = $target
    while ($cursor) {
      if ((Test-Path -LiteralPath $cursor) -and ((Get-Item -LiteralPath $cursor -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Link ou junction bloqueado: $cursor" }
      $parent = Split-Path -Parent $cursor
      if (!$parent -or $parent -eq $cursor) { break }
      $cursor = $parent
    }
    $target
  }
}

function Install-GambEditorVsix($Editor,[string]$Vsix,[string]$Version) {
  foreach ($profile in $Editor.Profiles) {
    $profileArgs = if ($profile) { @('--profile',$profile) } else { @() }
    Invoke-GambEditor $Editor (@('--install-extension',$Vsix,'--force') + $profileArgs) | Out-Host
    $list = @(Invoke-GambEditor $Editor (@('--list-extensions','--show-versions') + $profileArgs))
    if ($list -notcontains "gamberine.gamb-maestro-vscode@$Version") { throw "Versao nao confirmada em $($Editor.Name), perfil '$profile'." }
  }
}
Export-ModuleMember -Function Get-GambEditorInventory,Select-GambEditors,Assert-GambEditorTargets,Assert-GambEditorsClosed,Invoke-GambEditor,Assert-GambEditorVersions,Get-GambEditorBackupTargets,Install-GambEditorVsix
