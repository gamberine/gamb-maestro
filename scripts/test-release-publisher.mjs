import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';

test('publisher: verified uploads, retry, immutable version, protected tag and dry-run', async () => {
  const fixture = await mkdtemp(path.join(tmpdir(), 'gamb-release-publisher-'));
  const script = path.resolve('scripts/publish-release.mjs');
  const files = new Map();
  let release;
  let requests = 0;
  let uploads = 0;
  const server = createServer(async (req, res) => {
    requests++;
    if (req.headers['job-token'] !== 'fixture-only') {res.writeHead(403).end(); return;}
    if (req.url.includes('/packages/generic/')) {
      if (req.method === 'PUT') {
        const chunks = []; for await (const chunk of req) chunks.push(chunk);
        files.set(req.url, Buffer.concat(chunks)); uploads++; res.writeHead(201).end();
      } else if (files.has(req.url)) res.end(files.get(req.url));
      else res.writeHead(404).end();
    } else if (req.method === 'POST') {
      const chunks = []; for await (const chunk of req) chunks.push(chunk);
      const payload = JSON.parse(Buffer.concat(chunks).toString());
      if (release) res.writeHead(409).end();
      else {release = payload; res.writeHead(201).end('{}');}
    } else if (release) res.end(JSON.stringify(release));
    else res.writeHead(404).end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    for (const folder of ['outputs', 'distribution', 'docs']) await mkdir(path.join(fixture, folder));
    await writeFile(path.join(fixture, 'package.json'), '{"version":"1.1.0"}');
    await writeFile(path.join(fixture, 'distribution/channel-stable.json'), await readFile('distribution/channel-stable.json'));
    await writeFile(path.join(fixture, 'docs/RELEASE-1.1.0.md'), 'Fixture release');
    const names = ['gamb-maestro-1.1.0-windows.zip', 'gamb-maestro-skills-1.1.0.zip', 'gamb-maestro-vscode-1.1.0.vsix'];
    const manifest = [];
    for (const name of names) {
      const content = Buffer.from(`fixture:${name}`);
      await writeFile(path.join(fixture, 'outputs', name), content);
      manifest.push(`${createHash('sha256').update(content).digest('hex')}  ${name}`);
    }
    await writeFile(path.join(fixture, 'outputs/MANIFEST-SHA256.txt'), manifest.join('\n') + '\n');
    const setupManifest = [];
    for (const name of ['Instalar-Gamb-Maestro-1.1.0.cmd', 'gamb-maestro-1.1.0-instalacao-unica.zip']) {
      const content = Buffer.from(`fixture:${name}`);
      await writeFile(path.join(fixture, 'outputs', name), content);
      setupManifest.push(`${createHash('sha256').update(content).digest('hex')}  ${name}`);
    }
    await writeFile(path.join(fixture, 'outputs/MANIFEST-INSTALADOR-SHA256.txt'), setupManifest.join('\n') + '\n');
    const execute = (args = [], extra = {}) => new Promise((resolve) => {
      const child = spawn(process.execPath, [script, ...args], {cwd: fixture, windowsHide: true, env: {...process.env, CI_COMMIT_TAG: 'v1.1.0', CI_COMMIT_REF_PROTECTED: 'true', CI_JOB_TOKEN: 'fixture-only', CI_PROJECT_ID: 'fixture', CI_API_V4_URL: `http://127.0.0.1:${server.address().port}/api/v4`, ...extra}});
      let output = ''; child.stdout.on('data', (data) => {output += data;}); child.stderr.on('data', (data) => {output += data;});
      child.on('close', (code) => resolve({code, output}));
    });
    assert.equal((await execute(['--dry-run'])).code, 0);
    assert.equal(requests, 0);
    assert.equal((await execute([], {CI_COMMIT_REF_PROTECTED: 'false'})).code, 1);
    assert.equal(requests, 0);
    const first = await execute(); assert.equal(first.code, 0, first.output);
    assert.equal(uploads, 8); assert.equal(release.assets.links.length, 8);
    const again = await execute(); assert.equal(again.code, 0, again.output); assert.equal(uploads, 8);
    const artifactKey = [...files.keys()].find((key) => key.endsWith('.vsix'));
    files.set(artifactKey, Buffer.from('tampered'));
    const conflict = await execute(); assert.equal(conflict.code, 1); assert.match(conflict.output, /conteúdo diferente/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (!path.basename(fixture).startsWith('gamb-release-publisher-')) throw new Error('Fixture path invalid.');
    await rm(fixture, {recursive: true, force: true});
  }
});
