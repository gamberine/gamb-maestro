import { describe, expect, it } from 'vitest';
import { ExecutionGuard } from '../src/execution/execution-guard.js';
import type {
  ExecutionCheckpoint,
  CheckpointStore,
} from '../src/execution/checkpoint.js';
import type {
  ProviderAdapter,
} from '../src/execution/types.js';

class MemoryCheckpointStore implements CheckpointStore {
  last: ExecutionCheckpoint | null = null;

  async save<T>(checkpoint: ExecutionCheckpoint<T>): Promise<void> {
    this.last = checkpoint as ExecutionCheckpoint;
  }

  async get<T>(): Promise<ExecutionCheckpoint<T> | null> {
    return this.last as ExecutionCheckpoint<T> | null;
  }
}

describe('ExecutionGuard', () => {
  it('faz failover ao receber rate limit', async () => {
    const store = new MemoryCheckpointStore();
    const guard = new ExecutionGuard<string, string>(store);

    const first: ProviderAdapter<string, string> = {
      id: 'codex',
      enabled: true,
      execute: async () => {
        throw new Error('429');
      },
      classifyError: () => ({
        kind: 'rate_limited',
        message: 'rate limit',
        retry: { retryAfterMs: 60000 },
      }),
    };

    const second: ProviderAdapter<string, string> = {
      id: 'gemini',
      enabled: true,
      execute: async () => 'ok',
      classifyError: () => ({
        kind: 'fatal',
        message: 'unexpected',
      }),
    };

    const result = await guard.run('task-1', 'input', [first, second]);

    expect(result.status).toBe('ok');
    expect(result.providerId).toBe('gemini');
    expect(store.last?.state).toBe('completed');
  });

  it('pausa quando todos os provedores estão indisponíveis', async () => {
    const store = new MemoryCheckpointStore();
    const guard = new ExecutionGuard<string, string>(store);

    const adapter: ProviderAdapter<string, string> = {
      id: 'codex',
      enabled: true,
      execute: async () => {
        throw new Error('quota');
      },
      classifyError: () => ({
        kind: 'quota_exhausted',
        message: 'quota exhausted',
        retry: { retryAfterMs: 300000 },
      }),
    };

    const result = await guard.run('task-2', 'input', [adapter]);

    expect(result.status).toBe('paused');
    expect(store.last?.state).toBe('paused');
    expect(store.last?.retryAt).toBeTruthy();
  });
});
