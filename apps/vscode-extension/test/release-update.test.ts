import {createHash} from 'node:crypto';
import {describe, expect, it} from 'vitest';
import {checkStable, downloadVerifiedVsix, newerThan, releaseBase, stableChannel} from '../src/release-update.js';

const version = '1.2.1';
const file = 'gamb-maestro-vscode-' + version + '.vsix';
const base = releaseBase + '/download/v' + version + '/';

describe('canal de atualização do Gamb Maestro', () => {
  it('identifica versão nova e nunca rebaixa', () => {
    expect(newerThan('1.10.0', '1.2.1')).toBe(true);
    expect(newerThan('1.2.1', '1.2.1')).toBe(false);
    expect(newerThan('1.2.0', '1.2.1')).toBe(false);
  });
  it('consulta apenas o canal oficial e rejeita release não publicada', async () => {
    const run = (published: boolean) => async (url: RequestInfo | URL) => {
      expect(String(url)).toBe(stableChannel);
      return Response.json({version, release_tag: 'v' + version, publication_status: published ? 'published' : 'draft'});
    };
    await expect(checkStable('1.2.0', run(true))).resolves.toBe(version);
    await expect(checkStable(version, run(true))).resolves.toBeNull();
    await expect(checkStable('1.2.0', run(false))).rejects.toThrow('publicada');
  });
  it('entrega o VSIX apenas se a entrada SHA-256 for única e corresponder', async () => {
    const hash = createHash('sha256').update('pacote').digest('hex');
    const run = (payload: string, duplicate = false) => async (url: RequestInfo | URL) => {
      if (String(url) === base + 'MANIFEST-SHA256.txt') return new Response((hash + '  ' + file + '\n').repeat(duplicate ? 2 : 1));
      expect(String(url)).toBe(base + file);
      return new Response(payload);
    };
    expect((await downloadVerifiedVsix(version, run('pacote'))).bytes.toString()).toBe('pacote');
    await expect(downloadVerifiedVsix(version, run('alterado'))).rejects.toThrow('divergente');
    await expect(downloadVerifiedVsix(version, run('pacote', true))).rejects.toThrow('ambíguo');
  });
});
