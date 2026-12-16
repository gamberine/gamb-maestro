import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('runtime, catálogo e canais ativos usam GitHub',async () => {
  for (const file of ['public/app.js','public/index.html','distribution/channel-stable.json','distribution/downloads.json','packages/core/src/skills/cli.ts','apps/vscode-extension/src/skill-catalog.ts','scripts/check-gamb-maestro-update.ps1','scripts/update-gamb-maestro.ps1']) {
    const content = await readFile(file,'utf8');
    assert.doesNotMatch(content,/gitlab\.com|gitlab\.io|87031464/,file);
  }
});
