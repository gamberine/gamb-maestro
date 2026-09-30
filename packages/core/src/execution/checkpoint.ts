export interface ExecutionCheckpoint<T = unknown> {
  taskId: string;
  providerId?: string;
  state: 'ready' | 'running' | 'paused' | 'completed' | 'failed';
  payload?: T;
  retryAt?: string;
  updatedAt: string;
}

export interface CheckpointStore {
  save<T>(checkpoint: ExecutionCheckpoint<T>): Promise<void>;
  get<T>(taskId: string): Promise<ExecutionCheckpoint<T> | null>;
}
