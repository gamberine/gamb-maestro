import {createHash} from 'node:crypto';

export const releaseBase = 'https://github.com/gamberine/gamb-maestro/releases';
export const stableChannel = releaseBase + '/latest/download/channel-stable.json';
type Reader = typeof fetch;
const versionPattern = /^\d{1,6}\.\d{1,6}\.\d{1,6}$/;
async function read(url: string, request: Reader): Promise<Response> {
  const response = await request(url, {signal: AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error('GitHub HTTP ' + response.status);
  return response;
}
export function newerThan(available: string, installed: string): boolean {
  if (!versionPattern.test(available) || !versionPattern.test(installed)) throw new Error('Versão inválida no canal estável ou na instalação.');
  const current = installed.split('.').map(Number);
  return (available.split('.').map((part, index) => Number(part) - current[index]!).find(delta => delta !== 0) ?? 0) > 0;
}
export async function checkStable(installed: string, request: Reader = fetch): Promise<string | null> {
  const data = await (await read(stableChannel, request)).json() as {version?: unknown; release_tag?: unknown; publication_status?: unknown};
  if (!data || typeof data.version !== 'string' || data.release_tag !== 'v' + data.version || data.publication_status !== 'published') throw new Error('O canal estável não informou uma release publicada e válida.');
  return newerThan(data.version, installed) ? data.version : null;
}
export async function downloadVerifiedVsix(version: string, request: Reader = fetch) {
  if (!versionPattern.test(version)) throw new Error('Versão inválida do VSIX.');
  const name = 'gamb-maestro-vscode-' + version + '.vsix';
  const url = releaseBase + '/download/v' + version + '/';
  const manifest = await (await read(url + 'MANIFEST-SHA256.txt', request)).text();
  const entries = manifest.split(/\r?\n/).map(line => line.match(/^([a-f0-9]{64})\s+\*?([\w.-]+)$/i)).filter(entry => entry?.[2] === name);
  if (entries.length !== 1) throw new Error('Checksum do VSIX ausente ou ambíguo.');
  const bytes = Buffer.from(await (await read(url + name, request)).arrayBuffer());
  if (createHash('sha256').update(bytes).digest('hex') !== entries[0]![1]!.toLowerCase()) throw new Error('Checksum do VSIX divergente.');
  return {name, bytes};
}
