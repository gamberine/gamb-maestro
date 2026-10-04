import {randomBytes, randomUUID} from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type {ProviderDescriptor, ProviderRuntimeConfig} from '../providers/catalog.js';
import {selectConductor, type ConductorPolicy} from '../providers/conductor-policy.js';
import {readJsonWithRecovery, sanitizeStorageId, writeJsonAtomic} from '../state/atomic-json-file.js';

export interface DurableConductorLease {
  schemaVersion: '1.0.1';
  leaseId: string;
  taskId: string;
  goalId?: string;
  conductorId: string;
  deviceId: string;
  policyRevision: number;
  epoch: number;
  fencingToken: string;
  capsuleId: string;
  stepId?: string;
  strategyId?: string;
  acquiredAt: string;
  lastHeartbeatAt: string;
  expiresAt: string;
}

export interface ConductorHealthObservation {
  providerId: string;
  consecutiveHealthyProbes: number;
}

export type ConductorSupervisorDecision =
  | {status: 'keep'; conductorId: string; reason: 'active_conductor_healthy'}
  | {status: 'takeover'; conductorId: string; reason: 'lease_missing' | 'lease_expired' | 'active_conductor_unavailable'}
  | {status: 'failback_pending'; conductorId: string; reason: 'official_conductor_recovered'}
  | {status: 'failback'; conductorId: string; reason: 'official_conductor_recovered'}
  | {status: 'waiting'; reason: 'no_eligible_conductor' | 'approval_required' | 'checkpoint_required'};

function validateLease(value: unknown): DurableConductorLease {
  if (typeof value !== 'object' || value === null) throw new Error('conductor_lease_invalid');
  const lease = value as Record<string, unknown>;
  if (lease.schemaVersion !== '1.0.1') throw new Error('conductor_lease_schema_invalid');
  for (const key of ['leaseId', 'taskId', 'conductorId', 'deviceId', 'fencingToken', 'capsuleId', 'acquiredAt', 'lastHeartbeatAt', 'expiresAt']) {
    if (typeof lease[key] !== 'string' || !(lease[key] as string).trim()) throw new Error(`conductor_lease_${key}_invalid`);
  }
  if (!Number.isInteger(lease.epoch) || Number(lease.epoch) < 1) throw new Error('conductor_lease_epoch_invalid');
  if (!Number.isInteger(lease.policyRevision) || Number(lease.policyRevision) < 1) throw new Error('conductor_lease_policy_revision_invalid');
  return lease as unknown as DurableConductorLease;
}

export class ConductorLeaseConflictError extends Error {
  constructor(message: string, readonly lease: DurableConductorLease) {
    super(message);
    this.name = 'ConductorLeaseConflictError';
  }
}

export class StaleConductorAuthorityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StaleConductorAuthorityError';
  }
}

export class FileConductorLeaseStore {
  constructor(
    private readonly baseDir: string,
    private readonly now: () => Date = () => new Date(),
    private readonly staleLockMs = 30_000,
  ) {}

  private leasePath(taskId: string): string {
    return path.join(this.baseDir, `${sanitizeStorageId(taskId)}.conductor.json`);
  }

  private lockPath(taskId: string): string {
    return path.join(this.baseDir, `${sanitizeStorageId(taskId)}.conductor.lock`);
  }

  private async withLock<T>(taskId: string, operation: () => Promise<T>): Promise<T> {
    await fs.promises.mkdir(this.baseDir, {recursive: true});
    const lockPath = this.lockPath(taskId);
    let handle: fs.promises.FileHandle;
    try {
      handle = await fs.promises.open(lockPath, 'wx');
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'EEXIST') throw error;
      try {
        const stat = await fs.promises.stat(lockPath);
        if (this.now().getTime() - stat.mtimeMs <= this.staleLockMs) throw new Error('conductor_lease_operation_in_progress');
        await fs.promises.rm(lockPath, {force: true});
        handle = await fs.promises.open(lockPath, 'wx');
      } catch (recoveryError) {
        if ((recoveryError as Error).message === 'conductor_lease_operation_in_progress') throw recoveryError;
        if ((recoveryError as NodeJS.ErrnoException).code === 'EEXIST') throw new Error('conductor_lease_operation_in_progress');
        throw recoveryError;
      }
    }
    try {
      await handle.writeFile(JSON.stringify({pid: process.pid, createdAt: this.now().toISOString()}), 'utf8');
      return await operation();
    } finally {
      await handle.close();
      await fs.promises.rm(lockPath, {force: true});
    }
  }

  async get(taskId: string): Promise<DurableConductorLease | null> {
    return readJsonWithRecovery(this.leasePath(taskId), validateLease);
  }

  async claim(input: {
    taskId: string;
    goalId?: string;
    conductorId: string;
    deviceId: string;
    policyRevision: number;
    capsuleId: string;
    stepId?: string;
    strategyId?: string;
    ttlMs?: number;
    allowTakeover?: boolean;
  }): Promise<DurableConductorLease> {
    return this.withLock(input.taskId, async () => {
      const existing = await this.get(input.taskId);
      const now = this.now();
      const existingExpired = existing ? Date.parse(existing.expiresAt) <= now.getTime() : true;
      if (existing && !existingExpired && existing.conductorId !== input.conductorId) {
        throw new ConductorLeaseConflictError('conductor_lease_owned_by_another_conductor', existing);
      }
      if (existing && existingExpired && input.allowTakeover !== true && existing.conductorId !== input.conductorId) {
        throw new ConductorLeaseConflictError('conductor_takeover_not_authorized', existing);
      }
      const lease: DurableConductorLease = {
        schemaVersion: '1.0.1',
        leaseId: randomUUID(),
        taskId: input.taskId,
        goalId: input.goalId,
        conductorId: input.conductorId,
        deviceId: input.deviceId,
        policyRevision: input.policyRevision,
        epoch: (existing?.epoch ?? 0) + 1,
        fencingToken: randomBytes(32).toString('hex'),
        capsuleId: input.capsuleId,
        stepId: input.stepId,
        strategyId: input.strategyId,
        acquiredAt: now.toISOString(),
        lastHeartbeatAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + (input.ttlMs ?? 60_000)).toISOString(),
      };
      await writeJsonAtomic(this.leasePath(input.taskId), lease);
      return lease;
    });
  }

  async heartbeat(taskId: string, epoch: number, fencingToken: string, ttlMs = 60_000): Promise<DurableConductorLease> {
    return this.withLock(taskId, async () => {
      const existing = await this.get(taskId);
      if (!existing || existing.epoch !== epoch || existing.fencingToken !== fencingToken) {
        throw new StaleConductorAuthorityError('conductor_authority_stale');
      }
      const now = this.now();
      const renewed = {
        ...existing,
        lastHeartbeatAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + ttlMs).toISOString(),
      };
      await writeJsonAtomic(this.leasePath(taskId), renewed);
      return renewed;
    });
  }

  async assertAuthority(taskId: string, epoch: number, fencingToken: string): Promise<DurableConductorLease> {
    const existing = await this.get(taskId);
    if (!existing || existing.epoch !== epoch || existing.fencingToken !== fencingToken) {
      throw new StaleConductorAuthorityError('conductor_authority_stale');
    }
    if (Date.parse(existing.expiresAt) <= this.now().getTime()) {
      throw new StaleConductorAuthorityError('conductor_authority_expired');
    }
    return existing;
  }
}

function runtimeEligible(providerId: string, runtime: readonly ProviderRuntimeConfig[], now: Date): boolean {
  const state = runtime.find((item) => item.providerId === providerId);
  if (!state?.registered || !state.configured || !state.available || !state.enabled || !state.authorized || !state.healthy) return false;
  if (state.cooldownUntil && Date.parse(state.cooldownUntil) > now.getTime()) return false;
  return state.quotaRemainingRatio == null || state.quotaRemainingRatio > 0.02;
}

export function decideConductorContinuity(input: {
  policy: ConductorPolicy;
  providers: readonly ProviderDescriptor[];
  runtime: readonly ProviderRuntimeConfig[];
  lease: DurableConductorLease | null;
  observations?: readonly ConductorHealthObservation[];
  checkpointSafe: boolean;
  now?: Date;
}): ConductorSupervisorDecision {
  const now = input.now ?? new Date();
  const selection = selectConductor(input.policy, input.providers, input.runtime, now);
  if (selection.status === 'paused') return {status: 'waiting', reason: selection.reason};

  if (!input.lease) return {status: 'takeover', conductorId: selection.providerId, reason: 'lease_missing'};
  const expired = Date.parse(input.lease.expiresAt) <= now.getTime();
  if (expired) return {status: 'takeover', conductorId: selection.providerId, reason: 'lease_expired'};

  const activeEligible = runtimeEligible(input.lease.conductorId, input.runtime, now);
  if (!activeEligible) {
    if (!input.checkpointSafe) return {status: 'waiting', reason: 'checkpoint_required'};
    return {status: 'takeover', conductorId: selection.providerId, reason: 'active_conductor_unavailable'};
  }

  const officialId = input.policy.officialConductorId ?? input.policy.orderedProviderIds[0];
  const officialProbes = input.observations?.find((item) => item.providerId === officialId)?.consecutiveHealthyProbes ?? 0;
  const recoveryRequired = input.policy.recoveryProbeCount ?? 2;
  if (input.policy.allowAutomaticFailback === true && officialId && input.lease.conductorId !== officialId && selection.providerId === officialId && officialProbes >= recoveryRequired) {
    if (!input.checkpointSafe) return {status: 'failback_pending', conductorId: officialId, reason: 'official_conductor_recovered'};
    return {status: 'failback', conductorId: officialId, reason: 'official_conductor_recovered'};
  }
  return {status: 'keep', conductorId: input.lease.conductorId, reason: 'active_conductor_healthy'};
}
