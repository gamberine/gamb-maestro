import * as path from 'node:path';
import {describe, expect, it} from 'vitest';
import {planSftpUpload, validateRemoteProfile} from '../src/index.js';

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
});
