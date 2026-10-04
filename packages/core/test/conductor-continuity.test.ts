import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {
  DEFAULT_CONDUCTOR_ORDER,
  FileConductorLeaseStore,
  INITIAL_PROVIDER_CATALOG,
  StaleConductorAuthorityError,
  decideConductorContinuity,
  type ConductorPolicy,
  type ProviderRuntimeConfig,
} from '../src/index.js';

const policy: ConductorPolicy = {
  orderedProviderIds: [...DEFAULT_CONDUCTOR_ORDER],
  approvedProviderIds: ['codex', 'google-antigravity'],
  allowAutomaticPromotion: true,
  allowAutomaticFailback: true,
  failbackMode: 'safe_checkpoint',
  officialConductorId: 'codex',
  policyRevision: 1,
  recoveryProbeCount: 2,
};

function runtime(overrides: Partial<Record<string, Partial<ProviderRuntimeConfig>>> = {}): ProviderRuntimeConfig[] {
  return DEFAULT_CONDUCTOR_ORDER.map((providerId) => ({
    providerId,
    registered: true,
    configured: true,
    available: true,
    enabled: true,
    authorized: true,
    healthy: true,
    evidence: 'measured' as const,
    ...overrides[providerId],
  }));
}

describe('conductor continuity', () => {
  let tempDir: string;
  let nowMs: number;
  let store: FileConductorLeaseStore;

  beforeEach(async () => {
    tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'maestro-conductor-'));
    nowMs = Date.parse('2026-10-04T12:00:00.000Z');
    store = new FileConductorLeaseStore(tempDir, () => new Date(nowMs));
  });

  afterEach(async () => {
    await fs.promises.rm(tempDir, {recursive: true, force: true});
  });

  it('persiste lease, renova heartbeat e rejeita autoridade antiga', async () => {
    const first = await store.claim({taskId: 'task-1', conductorId: 'codex', deviceId: 'device-a', policyRevision: 1, capsuleId: 'capsule-1'});
    nowMs += 15_000;
    const renewed = await store.heartbeat('task-1', first.epoch, first.fencingToken);
    expect(Date.parse(renewed.expiresAt)).toBeGreaterThan(Date.parse(first.expiresAt));

    nowMs += 61_000;
    const second = await store.claim({taskId: 'task-1', conductorId: 'google-antigravity', deviceId: 'device-a', policyRevision: 1, capsuleId: 'capsule-1', allowTakeover: true});
    expect(second.epoch).toBe(2);
    await expect(store.assertAuthority('task-1', first.epoch, first.fencingToken)).rejects.toBeInstanceOf(StaleConductorAuthorityError);
  });

  it('recupera um bloqueio abandonado sem impedir a continuidade', async () => {
    const lockPath = path.join(tempDir, 'task-stale.conductor.lock');
    await fs.promises.writeFile(lockPath, '{"pid":0}', 'utf8');
    const staleAt = new Date(nowMs - 60_000);
    await fs.promises.utimes(lockPath, staleAt, staleAt);
    const lease = await store.claim({taskId: 'task-stale', conductorId: 'codex', deviceId: 'device-a', policyRevision: 1, capsuleId: 'capsule-stale'});
    expect(lease.epoch).toBe(1);
    expect(fs.existsSync(lockPath)).toBe(false);
  });

  it('promove o segundo condutor quando o oficial fica indisponivel', () => {
    const decision = decideConductorContinuity({
      policy,
      providers: INITIAL_PROVIDER_CATALOG,
      runtime: runtime({codex: {available: false, healthy: false}}),
      lease: null,
      checkpointSafe: true,
    });
    expect(decision).toEqual({status: 'takeover', conductorId: 'google-antigravity', reason: 'lease_missing'});
  });

  it('aguarda ponto seguro e depois devolve ao orquestrador oficial', async () => {
    const backupLease = await store.claim({taskId: 'task-2', conductorId: 'google-antigravity', deviceId: 'device-a', policyRevision: 1, capsuleId: 'capsule-2'});
    const pending = decideConductorContinuity({
      policy,
      providers: INITIAL_PROVIDER_CATALOG,
      runtime: runtime(),
      lease: backupLease,
      observations: [{providerId: 'codex', consecutiveHealthyProbes: 2}],
      checkpointSafe: false,
      now: new Date(nowMs),
    });
    expect(pending.status).toBe('failback_pending');

    const ready = decideConductorContinuity({
      policy,
      providers: INITIAL_PROVIDER_CATALOG,
      runtime: runtime(),
      lease: backupLease,
      observations: [{providerId: 'codex', consecutiveHealthyProbes: 2}],
      checkpointSafe: true,
      now: new Date(nowMs),
    });
    expect(ready).toEqual({status: 'failback', conductorId: 'codex', reason: 'official_conductor_recovered'});
  });

  it('nao retorna automaticamente quando a politica desativa o retorno', async () => {
    const backupLease = await store.claim({taskId: 'task-3', conductorId: 'google-antigravity', deviceId: 'device-a', policyRevision: 1, capsuleId: 'capsule-3'});
    const decision = decideConductorContinuity({
      policy: {...policy, allowAutomaticFailback: false},
      providers: INITIAL_PROVIDER_CATALOG,
      runtime: runtime(),
      lease: backupLease,
      observations: [{providerId: 'codex', consecutiveHealthyProbes: 3}],
      checkpointSafe: true,
      now: new Date(nowMs),
    });
    expect(decision).toEqual({status: 'keep', conductorId: 'google-antigravity', reason: 'active_conductor_healthy'});
  });
});
