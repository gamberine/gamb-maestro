import {cp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pipeline} from 'node:stream/promises';
import yazl from 'yazl';

const root = process.cwd();
const {version} = JSON.parse(await readFile('package.json', 'utf8'));
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid version.');
const output = path.join(root, 'outputs');
const stage = path.join(output, `setup-${version}`);
if (path.dirname(stage) !== output) throw new Error('Invalid stage.');
await rm(stage, {recursive: true, force: true});
await cp(path.join(output, `gamb-maestro-${version}-windows`), stage, {recursive: true});
await cp('scripts/install-global.ps1', path.join(stage, 'scripts/install-global.ps1'));
await cp('docs/INSTALADOR-UNICO.md', path.join(stage, 'docs/INSTALADOR-UNICO.md'));
const localLauncher = '@echo off\r\nsetlocal\r\npowershell.exe -NoLogo -NoProfile -File "%~dp0scripts\\install-global.ps1" -PackageRoot "%~dp0."\r\nif errorlevel 1 (echo Falha na instalacao. & pause & exit /b 1)\r\necho Instalacao concluida.\r\npause\r\n';
await writeFile(path.join(stage, 'INSTALAR-TUDO.cmd'), localLauncher);
await writeFile(path.join(stage, 'INSTALACAO-UNICA.txt'), 'Feche VS Code, VS Code Insiders e Antigravity. Execute INSTALAR-TUDO.cmd e selecione os editores compativeis.\r\nInstalacao global do usuario atual, em todos os projetos e perfis existentes dos editores selecionados.\r\nSomente skills cadastradas e extensao Gamb Maestro sao substituidas. Outras skills e configuracoes sao preservadas.\r\nNao instala os editores, nao exige administrador e nao altera politica de execucao.\r\n');
const zip = new yazl.ZipFile();
async function add(directory) {
  for (const entry of (await readdir(directory, {withFileTypes: true})).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) await add(full);
    else if (entry.isFile()) zip.addFile(full, path.relative(stage, full).split(path.sep).join('/'));
    else throw new Error('Links are not allowed.');
  }
}
await add(stage);
const zipName = `gamb-maestro-${version}-instalacao-unica.zip`;
const pending = pipeline(zip.outputStream, createWriteStream(path.join(output, zipName)));
zip.end(); await pending;
const payload = await readFile(path.join(output, zipName));
const hash = createHash('sha256').update(payload).digest('hex');
// The downloaded CMD is self-contained. It never executes merely because it was downloaded.
const bootstrap = `$ErrorActionPreference='Stop'; $text=[IO.File]::ReadAllText($env:GAMB_SETUP_SELF); $payload=[Convert]::FromBase64String(($text -split ':GAMB_PAYLOAD\\r?\\n',2)[1]); $sha=[Security.Cryptography.SHA256]::Create(); $actual=([BitConverter]::ToString($sha.ComputeHash($payload))).Replace('-','').ToLowerInvariant(); if($actual -ne '${hash}'){throw 'Pacote corrompido.'}; $tmp=Join-Path ([IO.Path]::GetTempPath()) ('gamb-setup-'+[Guid]::NewGuid().ToString('N')); New-Item -ItemType Directory -Path $tmp | Out-Null; try {$archive=Join-Path $tmp 'package.zip'; [IO.File]::WriteAllBytes($archive,$payload); $expanded=Join-Path $tmp 'package'; Expand-Archive -LiteralPath $archive -DestinationPath $expanded; & (Join-Path $expanded 'scripts/install-global.ps1') -PackageRoot $expanded; if(!$?){throw 'Falha na instalacao.'}} finally {if((Split-Path -Leaf $tmp) -notmatch '^gamb-setup-[a-f0-9]{32}$'){throw 'Temporario invalido.'}; Remove-Item -LiteralPath $tmp -Recurse -Force}`;
const cmdName = `Instalar-Gamb-Maestro-${version}.cmd`;
const cmd = `@echo off\r\nsetlocal\r\nset "GAMB_SETUP_SELF=%~f0"\r\npowershell.exe -NoLogo -NoProfile -Command "& { ${bootstrap} }"\r\nif errorlevel 1 (echo Falha. Leia a mensagem acima. & pause & exit /b 1)\r\necho Instalacao completa. Abra novamente seus editores.\r\npause\r\nexit /b 0\r\n:GAMB_PAYLOAD\r\n${payload.toString('base64').match(/.{1,120}/g).join('\r\n')}\r\n`;
await writeFile(path.join(output, cmdName), cmd, 'ascii');
const entries = await Promise.all([zipName, cmdName].map(async (name) => `${createHash('sha256').update(await readFile(path.join(output, name))).digest('hex')}  ${name}`));
await writeFile(path.join(output, 'MANIFEST-INSTALADOR-SHA256.txt'), entries.join('\n') + '\n');
console.log(`Created ${cmdName} and ${zipName}. Installer revision 3, payload ${version}.`);
