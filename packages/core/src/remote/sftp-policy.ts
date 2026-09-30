import * as path from 'node:path';
import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import * as os from 'node:os';
import {createHash, randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';

export interface RemoteProfile {
  id: string;
  hostAlias: string;
  remoteRoot: string;
}

export type SftpOperation =
  | {kind: 'list'; remotePath: string}
  | {kind: 'download'; remotePath: string; localPath: string}
  | {kind: 'upload'; localPath: string; remotePath: string; backupPath: string; confirmed: true};

export function safeRemotePath(value: string): boolean {
  return value.startsWith('/') && !/[\r\n\0]/.test(value) && !value.split('/').includes('..');
}

function insideRoot(remoteRoot: string, remotePath: string): boolean {
  const root = remoteRoot.endsWith('/') ? remoteRoot.slice(0, -1) : remoteRoot;
  return remotePath === root || remotePath.startsWith(`${root}/`);
}

function localPathInside(workspacePath: string, localPath: string): string {
  const workspace = path.resolve(workspacePath);
  const local = path.resolve(localPath);
  if (local !== workspace && !local.startsWith(`${workspace}${path.sep}`)) {
    throw new Error('Local file is outside the workspace.');
  }
  return local;
}

export function validateRemoteProfile(profile: RemoteProfile): RemoteProfile {
  if (!/^[A-Za-z0-9._-]+$/.test(profile.hostAlias)) throw new Error('Invalid SSH host alias.');
  if (!safeRemotePath(profile.remoteRoot)) throw new Error('Invalid remote root.');
  return {...profile};
}

export function planSftpUpload(options: {
  profile: RemoteProfile;
  workspacePath: string;
  localPath: string;
  remotePath: string;
  confirmed: boolean;
  timestamp?: string;
}): SftpOperation {
  validateRemoteProfile(options.profile);
  const workspace = path.resolve(options.workspacePath);
  const local = path.resolve(options.localPath);
  if (local !== workspace && !local.startsWith(`${workspace}${path.sep}`)) throw new Error('Local file is outside the workspace.');
  if (!safeRemotePath(options.remotePath) || !insideRoot(options.profile.remoteRoot, options.remotePath)) throw new Error('Remote file is outside the configured root.');
  if (!options.confirmed) throw new Error('SFTP upload requires explicit confirmation.');
  const timestamp = (options.timestamp ?? new Date().toISOString()).replace(/[:.]/g, '-');
  return {kind: 'upload', localPath: local, remotePath: options.remotePath, backupPath: `${options.remotePath}.backup-${timestamp}`, confirmed: true};
}

export interface ProcessRunRequest {
  command: 'sftp' | 'scp';
  args: readonly string[];
  stdin?: string;
  timeoutMs: number;
  signal?: AbortSignal;
}

export interface ProcessRunResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export type ProcessRunner = (request: ProcessRunRequest) => Promise<ProcessRunResult>;

export interface SftpExecutorOptions {
  knownHostsPath: string;
  runner?: ProcessRunner;
  timeoutMs?: number;
}

export interface RemoteEntry {
  name: string;
  remotePath: string;
}

export interface HashComparison {
  equal: boolean;
  algorithm: 'sha256';
  localHash: string;
  remoteHash: string;
}

export interface UploadResult {
  remotePath: string;
  backupPath?: string;
  created: boolean;
}

function quoteBatchPath(value: string): string {
  if (/[\r\n\0]/.test(value)) throw new Error('Unsafe path.');
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function defaultProcessRunner(request: ProcessRunRequest): Promise<ProcessRunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(request.command, [...request.args], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
      signal: request.signal,
    });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => child.kill(), request.timeoutMs);
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => { stdout += chunk; });
    child.stderr.on('data', (chunk: string) => { stderr += chunk; });
    child.on('error', (error) => { clearTimeout(timer); reject(error); });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({exitCode: code ?? -1, stdout, stderr});
    });
    child.stdin.end(request.stdin ?? '');
  });
}

async function sha256(filePath: string): Promise<string> {
  const hash = createHash('sha256');
  const stream = fs.createReadStream(filePath);
  for await (const chunk of stream) hash.update(chunk);
  return hash.digest('hex');
}

/**
 * Controlled OpenSSH SFTP executor. Authentication remains entirely under the
 * user's OpenSSH configuration and agent. Password prompts are disabled.
 */
export class ControlledSftpExecutor {
  private readonly runner: ProcessRunner;
  private readonly timeoutMs: number;
  private readonly knownHostsPath: string;

  constructor(options: SftpExecutorOptions) {
    if (!path.isAbsolute(options.knownHostsPath)) throw new Error('known_hosts path must be absolute.');
    this.knownHostsPath = options.knownHostsPath;
    if (!options.runner && !fs.existsSync(this.knownHostsPath)) {
      throw new Error('The required OpenSSH known_hosts file does not exist.');
    }
    this.runner = options.runner ?? defaultProcessRunner;
    this.timeoutMs = options.timeoutMs ?? 30_000;
  }

  private async batch(profile: RemoteProfile, commands: readonly string[], signal?: AbortSignal): Promise<ProcessRunResult> {
    validateRemoteProfile(profile);
    const result = await this.runner({
      command: 'sftp',
      args: [
        '-b', '-',
        '-oBatchMode=yes',
        '-oPasswordAuthentication=no',
        '-oNumberOfPasswordPrompts=0',
        '-oStrictHostKeyChecking=yes',
        `-oUserKnownHostsFile=${this.knownHostsPath}`,
        '--', profile.hostAlias,
      ],
      stdin: `${commands.join('\n')}\n`,
      timeoutMs: this.timeoutMs,
      signal,
    });
    if (result.exitCode !== 0) {
      const detail = result.stderr.trim() || result.stdout.trim() || `exit ${result.exitCode}`;
      throw new Error(`OpenSSH SFTP failed: ${detail}`);
    }
    return result;
  }

  private assertRemote(profile: RemoteProfile, remotePath: string): void {
    validateRemoteProfile(profile);
    if (!safeRemotePath(remotePath) || !insideRoot(profile.remoteRoot, remotePath)) {
      throw new Error('Remote file is outside the configured root.');
    }
  }

  async list(profile: RemoteProfile, remotePath: string = profile.remoteRoot, signal?: AbortSignal): Promise<RemoteEntry[]> {
    this.assertRemote(profile, remotePath);
    const result = await this.batch(profile, [`ls -1 ${quoteBatchPath(remotePath)}`], signal);
    return result.stdout.split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('sftp>'))
      .map((name) => ({name: path.posix.basename(name), remotePath: name.startsWith('/') ? name : path.posix.join(remotePath, name)}));
  }

  async download(profile: RemoteProfile, workspacePath: string, remotePath: string, localPath: string, signal?: AbortSignal): Promise<string> {
    this.assertRemote(profile, remotePath);
    const safeLocalPath = localPathInside(workspacePath, localPath);
    await fsp.mkdir(path.dirname(safeLocalPath), {recursive: true});
    await this.batch(profile, [`get ${quoteBatchPath(remotePath)} ${quoteBatchPath(safeLocalPath)}`], signal);
    return safeLocalPath;
  }

  async compareSha256(profile: RemoteProfile, workspacePath: string, localPath: string, remotePath: string, signal?: AbortSignal): Promise<HashComparison> {
    const safeLocalPath = localPathInside(workspacePath, localPath);
    this.assertRemote(profile, remotePath);
    const tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'gamb-maestro-sftp-'));
    const remoteCopy = path.join(tempDir, 'remote-copy');
    try {
      await this.batch(profile, [`get ${quoteBatchPath(remotePath)} ${quoteBatchPath(remoteCopy)}`], signal);
      const [localHash, remoteHash] = await Promise.all([sha256(safeLocalPath), sha256(remoteCopy)]);
      return {equal: localHash === remoteHash, algorithm: 'sha256', localHash, remoteHash};
    } finally {
      await fsp.rm(tempDir, {recursive: true, force: true});
    }
  }

  async upload(profile: RemoteProfile, workspacePath: string, localPath: string, remotePath: string, confirmed: boolean, signal?: AbortSignal): Promise<UploadResult> {
    const plan = planSftpUpload({profile, workspacePath, localPath, remotePath, confirmed});
    if (plan.kind !== 'upload') throw new Error('Invalid upload plan.');
    const temporaryRemotePath = `${plan.remotePath}.upload-${randomUUID()}`;
    let exists = true;
    try {
      await this.batch(profile, [`ls -l ${quoteBatchPath(plan.remotePath)}`], signal);
    } catch (error) {
      if (error instanceof Error && /no such file|not found/i.test(error.message)) exists = false;
      else throw error;
    }

    const commands = [`put ${quoteBatchPath(plan.localPath)} ${quoteBatchPath(temporaryRemotePath)}`];
    if (exists) commands.push(`rename ${quoteBatchPath(plan.remotePath)} ${quoteBatchPath(plan.backupPath)}`);
    commands.push(`rename ${quoteBatchPath(temporaryRemotePath)} ${quoteBatchPath(plan.remotePath)}`);
    await this.batch(profile, commands, signal);
    return {remotePath: plan.remotePath, backupPath: exists ? plan.backupPath : undefined, created: !exists};
  }
}
