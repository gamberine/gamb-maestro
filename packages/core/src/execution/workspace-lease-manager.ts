import * as path from 'node:path';
import { TaskLease } from './delegated-types.js';

export class LeaseConflictError extends Error {
  constructor(
    message: string,
    public readonly existingLease: TaskLease,
    public readonly conflictType: 'workspace' | 'provider',
  ) {
    super(message);
    this.name = 'LeaseConflictError';
  }
}

export class WorkspaceLeaseManager {
  private readonly activeLeases = new Map<string, TaskLease>();

  private normalizePath(p: string): string {
    return path.resolve(p).toLowerCase();
  }

  private isExpired(lease: TaskLease, nowMs: number): boolean {
    return Date.parse(lease.expiresAt) <= nowMs;
  }

  private pruneExpired(nowMs: number): void {
    for (const [id, lease] of this.activeLeases.entries()) {
      if (this.isExpired(lease, nowMs)) {
        this.activeLeases.delete(id);
      }
    }
  }

  async acquire(
    taskId: string,
    workspacePath: string,
    providerId: string,
    ttlMs: number = 30000,
  ): Promise<TaskLease> {
    const now = Date.now();
    this.pruneExpired(now);

    const normWorkspace = this.normalizePath(workspacePath);

    // Check workspace collision
    for (const lease of this.activeLeases.values()) {
      if (this.normalizePath(lease.workspacePath) === normWorkspace) {
        if (lease.taskId !== taskId && !this.isExpired(lease, now)) {
          throw new LeaseConflictError(
            `Workspace '${workspacePath}' is currently locked by task '${lease.taskId}' until ${lease.expiresAt}`,
            lease,
            'workspace',
          );
        }
      }
    }

    // Check provider collision (single-task concurrency per provider)
    for (const lease of this.activeLeases.values()) {
      if (lease.providerId === providerId) {
        if (lease.taskId !== taskId && !this.isExpired(lease, now)) {
          throw new LeaseConflictError(
            `Provider '${providerId}' is currently busy with task '${lease.taskId}' until ${lease.expiresAt}`,
            lease,
            'provider',
          );
        }
      }
    }

    const acquiredAt = new Date(now).toISOString();
    const expiresAt = new Date(now + ttlMs).toISOString();
    const leaseId = `lease_${taskId}_${now}_${Math.random().toString(36).slice(2, 8)}`;

    const lease: TaskLease = {
      leaseId,
      taskId,
      workspacePath,
      providerId,
      acquiredAt,
      expiresAt,
    };

    this.activeLeases.set(leaseId, lease);
    return lease;
  }

  async release(lease: TaskLease): Promise<void> {
    this.activeLeases.delete(lease.leaseId);
  }

  isWorkspaceLocked(workspacePath: string): boolean {
    const now = Date.now();
    this.pruneExpired(now);
    const norm = this.normalizePath(workspacePath);
    for (const lease of this.activeLeases.values()) {
      if (this.normalizePath(lease.workspacePath) === norm && !this.isExpired(lease, now)) {
        return true;
      }
    }
    return false;
  }

  isProviderLocked(providerId: string): boolean {
    const now = Date.now();
    this.pruneExpired(now);
    for (const lease of this.activeLeases.values()) {
      if (lease.providerId === providerId && !this.isExpired(lease, now)) {
        return true;
      }
    }
    return false;
  }

  clear(): void {
    this.activeLeases.clear();
  }
}

