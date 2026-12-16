import {bundleSkills} from './bundle-skills.mjs';
import {mkdir, readFile, cp, rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');
const extensionRoot = path.join(repoRoot, 'apps', 'vscode-extension');
const manifest = JSON.parse(await readFile(path.join(extensionRoot, 'package.json'), 'utf8'));
const outputDir = path.join(repoRoot, 'outputs');
const outputPath = path.join(outputDir, `gamb-maestro-vscode-${manifest.version}.vsix`);
const require = createRequire(import.meta.url);
const {createVSIX} = require('@vscode/vsce/out/api');

const bundle = path.join(extensionRoot, 'bundle');
await rm(bundle, {recursive: true, force: true});
await mkdir(path.join(bundle, 'skills'), {recursive: true});
await bundleSkills(repoRoot, path.join(bundle,'skills'), outputDir);
await cp(path.join(repoRoot, 'MAESTRO-CONSOLIDADO.md'), path.join(bundle, 'MAESTRO-CONSOLIDADO.md'));
await mkdir(outputDir, {recursive: true});
await createVSIX({
  cwd: extensionRoot,
  packagePath: outputPath,
  dependencies: false,
  gitTagVersion: false,
});
