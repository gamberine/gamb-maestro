import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {ControlledSftpExecutor, planSftpUpload, validateRemoteProfile, type ProcessRunner} from '../src/index.js';

const tempDirectories: string[] = [];

async function tempDirectory(): Promise<string> {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'gamb-sftp-test-'));
  tempDirectories.push(directory);
  return directory;
}

afterEach(async () => {
  await Promise.all(tempDirectories.splice(0).map((directory) => fs.rm(directory, {recursive: true, force: true})));
});

describe('SFTP policy', () => {
  it('rejects unsafe aliases and paths', () => {
    expect(() => validateRemoteProfile({id: '1', hostAlias: 'host;rm', remoteRoot: '/srv/site'})).toThrow();
    expect(() => validateRemoteProfile({id: '1', hostAlias: 'site', remoteRoot: '/../etc'})).toThrow();
  });

  it('requires confirmation and plans a backup before upload', () => {
    const workspace = path.resolve('C:/workspace');
    const profile = {id: '1', hostAlias: 'site', remoteRoot: '/srv/site'};
    expect(() => planSftpUpload({profile, workspacePath: workspace, localPath: path.join(workspace, 'index.php'), remotePath: '/srv/site/index.php', confirmed: false})).toThrow('confirmation');
    const plan = planSftpUpload({profile, workspacePath: workspace, localPath: path.join(workspace, 'index.php'), remotePath: '/srv/site/index.php', confirmed: true, timestamp: '2026-09-28T12:00:00.000Z'});
    expect(plan.kind).toBe('upload');
    if (plan.kind === 'upload') expect(plan.backupPath).toContain('.backup-2026-09-28T12-00-00-000Z');
  });

  it('uses strict host-key checking and disables password prompts', async () => {
    const runner = vi.fn<ProcessRunner>(async () => ({exitCode: 0, stdout: 'index.php\nassets\n', stderr: ''}));
    const executor = new ControlledSftpExecutor({knownHostsPath: path.resolve('known_hosts'), runner});
    const entries = await executor.list({id: '1', hostAlias: 'production', remoteRoot: '/srv/site'});

    expect(entries.map((entry) => entry.name)).toEqual(['index.php', 'assets']);
    const request = runner.mock.calls[0]?.[0];
    expect(request?.command).toBe('sftp');
    expect(request?.args).toContain('-oStrictHostKeyChecking=yes');
    expect(request?.args).toContain('-oBatchMode=yes');
    expect(request?.args).toContain('-oPasswordAuthentication=no');
    expect(request?.args.some((argument) => argument.startsWith('-oUserKnownHostsFile='))).toBe(true);
  });

  it('downloads inside the workspace and rejects paths outside it', async () => {
    const workspace = await tempDirectory();
    const runner = vi.fn<ProcessRunner>(async (request) => {
      const localPath = request.stdin?.match(/get\s+"[^"]+"\s+"([^"]+)"/)?.[1];
      if (localPath) await fs.writeFile(localPath, 'remote');
      return {exitCode: 0, stdout: '', stderr: ''};
    });
    const executor = new ControlledSftpExecutor({knownHostsPath: path.resolve('known_hosts'), runner});
    const profile = {id: '1', hostAlias: 'production', remoteRoot: '/srv/site'};
    const destination = path.join(workspace, 'nested', 'index.php');

    await expect(executor.download(profile, workspace, '/srv/site/index.php', destination)).resolves.toBe(destination);
    await expect(fs.readFile(destination, 'utf8')).resolves.toBe('remote');
    await expect(executor.download(profile, workspace, '/srv/site/index.php', path.resolve(workspace, '..', 'outside.php'))).rejects.toThrow('outside');
  });

  it('compares local and remote SHA-256 without remote shell execution', async () => {
    const workspace = await tempDirectory();
    const localPath = path.join(workspace, 'index.php');
    await fs.writeFile(localPath, 'same-content');
    const runner = vi.fn<ProcessRunner>(async (request) => {
      const destination = request.stdin?.match(/get\s+"[^"]+"\s+"([^"]+)"/)?.[1];
      if (destination) await fs.writeFile(destination, 'same-content');
      return {exitCode: 0, stdout: '', stderr: ''};
    });
    const executor = new ControlledSftpExecutor({knownHostsPath: path.resolve('known_hosts'), runner});

    const comparison = await executor.compareSha256({id: '1', hostAlias: 'production', remoteRoot: '/srv/site'}, workspace, localPath, '/srv/site/index.php');
    expect(comparison.equal).toBe(true);
    expect(comparison.localHash).toBe(comparison.remoteHash);
  });

  it('uploads to a temporary path and backs up the existing remote file first', async () => {
    const workspace = await tempDirectory();
    const localPath = path.join(workspace, 'index.php');
    await fs.writeFile(localPath, 'new');
    const requests: string[] = [];
    const runner: ProcessRunner = async (request) => {
      requests.push(request.stdin ?? '');
      return {exitCode: 0, stdout: '', stderr: ''};
    };
    const executor = new ControlledSftpExecutor({knownHostsPath: path.resolve('known_hosts'), runner});
    const profile = {id: '1', hostAlias: 'production', remoteRoot: '/srv/site'};

    await expect(executor.upload(profile, workspace, localPath, '/srv/site/index.php', false)).rejects.toThrow('confirmation');
    const result = await executor.upload(profile, workspace, localPath, '/srv/site/index.php', true);
    expect(result.created).toBe(false);
    expect(result.backupPath).toContain('/srv/site/index.php.backup-');
    expect(requests[1]).toMatch(/^put /);
    expect(requests[1]).toContain('rename "/srv/site/index.php" "/srv/site/index.php.backup-');
    expect(requests[1]).toContain('rename "/srv/site/index.php.upload-');
  });

  it('does not treat host-key or authentication failure as a missing remote file', async () => {
    const workspace = await tempDirectory();
    const localPath = path.join(workspace, 'index.php');
    await fs.writeFile(localPath, 'new');
    const runner: ProcessRunner = async () => ({exitCode: 255, stdout: '', stderr: 'Host key verification failed.'});
    const executor = new ControlledSftpExecutor({knownHostsPath: path.resolve('known_hosts'), runner});

    await expect(executor.upload({id: '1', hostAlias: 'production', remoteRoot: '/srv/site'}, workspace, localPath, '/srv/site/index.php', true)).rejects.toThrow('Host key verification failed');
  });
});
