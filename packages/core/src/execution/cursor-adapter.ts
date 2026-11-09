import {execFile} from 'node:child_process';
import {existsSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {promisify} from 'node:util';
import type {ProviderAdapter, ProviderFailureKind} from './types.js';

const run = promisify(execFile);

/** Resolve only Cursor's own runtime, never an unrelated `agent` on PATH. */
export function resolveCursorCli(root = join(process.env.USERPROFILE ?? '', 'AppData', 'Local', 'cursor-agent')): {executable: string; entry: string} | undefined {
  const versions = join(root, 'versions');
  if (!existsSync(versions)) return undefined;
  const names = readdirSync(versions).filter((name) => /^\d{4}\.\d{2}\.\d{2}(?:-\d{2}-\d{2}-\d{2})?-[a-f0-9]+$/.test(name)).sort().reverse();
  for (const name of names) {
    const executable = join(versions, name, 'node.exe');
    const entry = join(versions, name, 'index.js');
    if (existsSync(executable) && existsSync(entry)) return {executable, entry};
  }
  return undefined;
}

export interface CursorTaskInput {
  prompt: string;
  workspace: string;
  /** Verified by the conductor for this task; authentication alone is insufficient. */
  freeUsageVerified: boolean;
  timeoutMs?: number;
}

export class CursorAdapter implements ProviderAdapter<CursorTaskInput, {text: string}> {
  readonly id = 'cursor';
  readonly enabled = true;
  constructor(private readonly cli = resolveCursorCli(), private readonly executeFile = run) {}

  async execute(input: CursorTaskInput): Promise<{text: string}> {
    if (!input.freeUsageVerified) throw new Error('cursor_free_usage_not_verified');
    if (!this.cli) throw new Error('cursor_cli_unavailable');
    if (!input.prompt.trim() || !existsSync(input.workspace)) throw new Error('cursor_invalid_task');
    const env = {...process.env};
    delete env.CURSOR_API_KEY;
    delete env.CURSOR_API_ENDPOINT;
    delete env.ELECTRON_RUN_AS_NODE;
    const account = await this.executeFile(this.cli.executable, [this.cli.entry, 'about', '--format', 'json'], {env, windowsHide: true, timeout: 15000, maxBuffer: 65536});
    const info = JSON.parse(String(account.stdout)) as {subscriptionTier?: string};
    if (info.subscriptionTier?.toLowerCase() !== 'free') throw new Error('cursor_free_usage_not_verified');
    const {stdout} = await this.executeFile(this.cli.executable, [this.cli.entry,
      '--print', '--mode', 'plan', '--model', 'auto', '--output-format', 'text', '--trust', '--workspace', input.workspace, input.prompt,
    ], {cwd: input.workspace, env, windowsHide: true, timeout: input.timeoutMs ?? 120000, maxBuffer: 2 * 1024 * 1024});
    if (!String(stdout).trim()) throw new Error('cursor_empty_response');
    return {text: String(stdout).trim()};
  }

  classifyError(error: unknown): {kind: ProviderFailureKind; message: string} {
    const raw = error instanceof Error ? error.message : String(error);
    if (/quota|usage limit|limit reached|upgrade|credit|free_usage/i.test(raw)) return {kind: 'quota_exhausted', message: 'Cursor sem cota gratuita comprovada; tarefa pausada.'};
    if (/429|rate.?limit/i.test(raw)) return {kind: 'rate_limited', message: 'Cursor temporariamente limitado.'};
    return {kind: 'fatal', message: 'Cursor indisponível ou execução interrompida; sem fallback pago.'};
  }
}
