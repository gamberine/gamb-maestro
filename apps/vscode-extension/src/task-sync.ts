import {type FileCheckpointStore, type TaskRecord, validateTaskRecord} from '@gamb-maestro/core';

export const TASKS_SYNC_KEY = 'gambMaestro.tasks.metadata.v1';

export interface SyncMemento {
  get<T>(key: string, defaultValue: T): T;
  update(key: string, value: unknown): Thenable<void>;
  setKeysForSync(keys: readonly string[]): void;
}

const MAX_TEXT_LENGTH = 2_000;
function sanitizedText(value: string, maxLength = MAX_TEXT_LENGTH): string {
  return value
    .slice(0, maxLength)
    .replace(/\b(bearer)\s+[a-z0-9._~+/=-]+/gi, '$1 [redacted]')
    .replace(/\b(password|secret|token|api.?key|credential)\s*[:=]\s*[^\s,;]+/gi, '$1=[redacted]');
}

function sanitizedList(values: string[] | undefined): string[] | undefined {
  return values?.slice(0, 100).map((value) => sanitizedText(value));
}

/**
 * Produces the operational metadata allowed to leave the current machine.
 * File paths and detailed test errors remain exclusively in FileCheckpointStore.
 */
export function sanitizeTaskForSync(input: unknown): TaskRecord | null {
  let task: TaskRecord;
  try {
    task = validateTaskRecord(input);
  } catch {
    return null;
  }

  return {
    schemaVersion: task.schemaVersion,
    id: sanitizedText(task.id, 160),
    projectId: sanitizedText(task.projectId, 200),
    objective: sanitizedText(task.objective),
    conductor: sanitizedText(task.conductor, 80),
    worker: task.worker ? sanitizedText(task.worker, 80) : undefined,
    provider: task.provider ? sanitizedText(task.provider, 80) : undefined,
    status: task.status,
    startedAt: task.startedAt,
    updatedAt: task.updatedAt,
    completedSteps: sanitizedList(task.completedSteps) ?? [],
    pendingSteps: sanitizedList(task.pendingSteps) ?? [],
    filesModified: [],
    tests: task.tests?.slice(0, 100).map((test) => ({
      name: sanitizedText(test.name, 200),
      passed: test.passed,
      durationMs: test.durationMs,
    })),
    blockers: sanitizedList(task.blockers),
    resumeInstruction: task.resumeInstruction ? sanitizedText(task.resumeInstruction) : undefined,
    // Runtime metadata is intentionally local. Even innocent-looking keys can
    // contain paths, command fragments or provider details in their values.
    metadata: undefined,
    conductorOrder: sanitizedList(task.conductorOrder),
    approvedConductors: sanitizedList(task.approvedConductors),
    authorizedProviders: sanitizedList(task.authorizedProviders),
    allowPaidProviders: task.allowPaidProviders,
    officialConductor: task.officialConductor ? sanitizedText(task.officialConductor, 80) : undefined,
    activeConductor: task.activeConductor ? sanitizedText(task.activeConductor, 80) : undefined,
    conductorEpoch: task.conductorEpoch,
    conductorPolicyRevision: task.conductorPolicyRevision,
    contextCapsuleId: task.contextCapsuleId ? sanitizedText(task.contextCapsuleId, 160) : undefined,
    continuityRequired: task.continuityRequired,
  };
}

function isNewer(candidate: TaskRecord, current: TaskRecord): boolean {
  return Date.parse(candidate.updatedAt) > Date.parse(current.updatedAt);
}

export class TaskSyncService {
  constructor(
    private readonly state: SyncMemento,
    private readonly store: FileCheckpointStore,
    private readonly projectId: string,
  ) {}

  register(additionalKeys: readonly string[] = []): boolean {
    // Host forks may expose Memento without supporting Settings Sync.
    try {
      if (typeof this.state.setKeysForSync !== 'function') return false;
      this.state.setKeysForSync([TASKS_SYNC_KEY, ...additionalKeys]);
      return true;
    } catch {return false;}
  }

  async reconcile(): Promise<TaskRecord[]> {
    const localIds = await this.store.listTasks();
    const localTasks = (await Promise.all(localIds.map((id) => this.store.getTask(id))))
      .filter((task): task is TaskRecord => task !== null && task.projectId === this.projectId);
    const remoteValue = this.state.get<unknown>(TASKS_SYNC_KEY, []);
    const allRemoteTasks = Array.isArray(remoteValue)
      ? remoteValue.map(sanitizeTaskForSync).filter((task): task is TaskRecord => task !== null)
      : [];
    const remoteTasks = allRemoteTasks.filter((task) => task.projectId === this.projectId);

    const merged = new Map<string, {task: TaskRecord; source: 'local' | 'remote'}>();
    for (const task of localTasks) {
      const sanitized = sanitizeTaskForSync(task);
      if (sanitized) merged.set(sanitized.id, {task: sanitized, source: 'local'});
    }
    for (const task of remoteTasks) {
      const current = merged.get(task.id);
      if (!current || isNewer(task, current.task)) merged.set(task.id, {task, source: 'remote'});
    }

    const tasks = [...merged.values()]
      .map(({task}) => task)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    for (const {task, source} of merged.values()) {
      if (source === 'remote') await this.store.saveTask(task);
    }
    const otherProjects = allRemoteTasks.filter((task) => task.projectId !== this.projectId);
    await this.state.update(TASKS_SYNC_KEY, [...otherProjects, ...tasks]);
    return tasks;
  }
}
