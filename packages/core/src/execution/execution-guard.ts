import {
  ExecutionResult,
  ProviderAdapter,
} from './types.js';
import {
  CheckpointStore,
} from './checkpoint.js';

export class ExecutionGuard<TInput = unknown, TOutput = unknown> {
  constructor(
    private readonly checkpointStore: CheckpointStore,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async run(
    taskId: string,
    input: TInput,
    adapters: ProviderAdapter<TInput, TOutput>[],
  ): Promise<ExecutionResult<TOutput>> {
    const active = adapters.filter((adapter) => adapter.enabled);

    if (active.length === 0) {
      await this.checkpointStore.save({
        taskId,
        state: 'paused',
        updatedAt: this.now().toISOString(),
      });

      return {
        status: 'paused',
        providerId: 'none',
        retry: { reason: 'no_enabled_provider' },
      };
    }

    let lastFailure:
      | { providerId: string; message: string }
      | undefined;

    for (const adapter of active) {
      await this.checkpointStore.save({
        taskId,
        providerId: adapter.id,
        state: 'running',
        updatedAt: this.now().toISOString(),
      });

      try {
        const value = await adapter.execute(input);

        await this.checkpointStore.save({
          taskId,
          providerId: adapter.id,
          state: 'completed',
          updatedAt: this.now().toISOString(),
        });

        return { status: 'ok', value, providerId: adapter.id };
      } catch (error) {
        const failure = adapter.classifyError(error);
        lastFailure = {
          providerId: adapter.id,
          message: failure.message,
        };

        if (
          failure.kind === 'rate_limited' ||
          failure.kind === 'quota_exhausted' ||
          failure.kind === 'transient'
        ) {
          // Tenta o próximo adapter antes de pausar.
          if (adapter !== active[active.length - 1]) {
            continue;
          }

          const retryAt =
            failure.retry?.retryAfterMs != null
              ? new Date(
                  this.now().getTime() + failure.retry.retryAfterMs,
                ).toISOString()
              : undefined;

          await this.checkpointStore.save({
            taskId,
            providerId: adapter.id,
            state: 'paused',
            retryAt,
            updatedAt: this.now().toISOString(),
          });

          return {
            status: 'paused',
            providerId: adapter.id,
            retry: failure.retry,
          };
        }

        await this.checkpointStore.save({
          taskId,
          providerId: adapter.id,
          state: 'failed',
          updatedAt: this.now().toISOString(),
        });

        return {
          status: 'failed',
          providerId: adapter.id,
          error: failure.message,
        };
      }
    }

    return {
      status: 'failed',
      providerId: lastFailure?.providerId ?? 'unknown',
      error: lastFailure?.message ?? 'execution_failed',
    };
  }
}
