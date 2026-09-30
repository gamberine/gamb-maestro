import * as path from 'node:path';

export interface RemoteProfile {
  id: string;
  hostAlias: string;
  remoteRoot: string;
}

export type SftpOperation =
  | {kind: 'list'; remotePath: string}
  | {kind: 'download'; remotePath: string; localPath: string}
  | {kind: 'upload'; localPath: string; remotePath: string; backupPath: string; confirmed: true};

function safeRemotePath(value: string): boolean {
  return value.startsWith('/') && !/[\r\n\0]/.test(value) && !value.split('/').includes('..');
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
  if (!safeRemotePath(options.remotePath) || !options.remotePath.startsWith(options.profile.remoteRoot)) throw new Error('Remote file is outside the configured root.');
  if (!options.confirmed) throw new Error('SFTP upload requires explicit confirmation.');
  const timestamp = (options.timestamp ?? new Date().toISOString()).replace(/[:.]/g, '-');
  return {kind: 'upload', localPath: local, remotePath: options.remotePath, backupPath: `${options.remotePath}.backup-${timestamp}`, confirmed: true};
}
