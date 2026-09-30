export type ProviderFailureKind =
  | 'rate_limited'
  | 'quota_exhausted'
  | 'transient'
  | 'fatal';

export interface RetryHint {
  retryAfterMs?: number;
  reason?: string;
}

export type ExecutionResult<T> =
  | { status: 'ok'; value: T; providerId: string }
  | { status: 'paused'; providerId: string; retry?: RetryHint }
  | { status: 'failed'; providerId: string; error: string };

export interface ProviderAdapter<TInput = unknown, TOutput = unknown> {
  readonly id: string;
  readonly enabled: boolean;
  execute(input: TInput): Promise<TOutput>;
  classifyError(error: unknown): {
    kind: ProviderFailureKind;
    retry?: RetryHint;
    message: string;
  };
}
