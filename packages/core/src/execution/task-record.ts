export type TaskOperationalStatus =
  | 'ready'
  | 'running'
  | 'paused'
  | 'blocked'
  | 'completed'
  | 'failed';

export interface TaskTestSummary {
  name: string;
  passed: boolean;
  durationMs?: number;
  error?: string;
}

export interface TaskRecord {
  schemaVersion?: '0.7.0' | '1.0.0' | '1.0.1';
  id: string;
  projectId: string;
  objective: string;
  conductor: string;
  worker?: string;
  provider?: string;
  status: TaskOperationalStatus;
  startedAt: string;
  updatedAt: string;
  completedSteps: string[];
  pendingSteps: string[];
  filesModified: string[];
  tests?: TaskTestSummary[];
  blockers?: string[];
  resumeInstruction?: string;
  metadata?: Record<string, string | number | boolean>;
  conductorOrder?: string[];
  approvedConductors?: string[];
  authorizedProviders?: string[];
  allowPaidProviders?: boolean;
  officialConductor?: string;
  activeConductor?: string;
  conductorEpoch?: number;
  conductorPolicyRevision?: number;
  contextCapsuleId?: string;
  continuityRequired?: boolean;
}

export function validateTaskRecord(data: unknown): TaskRecord {
  if (typeof data !== 'object' || data === null) {
    throw new Error('TaskRecord must be a non-null object');
  }

  const record = data as Record<string, unknown>;

  if (typeof record.id !== 'string' || !record.id.trim()) {
    throw new Error('TaskRecord.id must be a non-empty string');
  }

  if (typeof record.projectId !== 'string' || !record.projectId.trim()) {
    throw new Error('TaskRecord.projectId must be a non-empty string');
  }

  if (typeof record.objective !== 'string' || !record.objective.trim()) {
    throw new Error('TaskRecord.objective must be a non-empty string');
  }

  if (typeof record.conductor !== 'string' || !record.conductor.trim()) {
    throw new Error('TaskRecord.conductor must be a non-empty string');
  }

  const validStatuses: TaskOperationalStatus[] = [
    'ready',
    'running',
    'paused',
    'blocked',
    'completed',
    'failed',
  ];
  if (
    typeof record.status !== 'string' ||
    !validStatuses.includes(record.status as TaskOperationalStatus)
  ) {
    throw new Error(`Invalid TaskRecord.status: ${String(record.status)}`);
  }

  if (typeof record.startedAt !== 'string' || isNaN(Date.parse(record.startedAt))) {
    throw new Error('TaskRecord.startedAt must be a valid ISO date string');
  }

  if (typeof record.updatedAt !== 'string' || isNaN(Date.parse(record.updatedAt))) {
    throw new Error('TaskRecord.updatedAt must be a valid ISO date string');
  }

  if (
    !Array.isArray(record.completedSteps) ||
    !record.completedSteps.every((s) => typeof s === 'string')
  ) {
    throw new Error('TaskRecord.completedSteps must be an array of strings');
  }

  if (
    !Array.isArray(record.pendingSteps) ||
    !record.pendingSteps.every((s) => typeof s === 'string')
  ) {
    throw new Error('TaskRecord.pendingSteps must be an array of strings');
  }

  if (
    !Array.isArray(record.filesModified) ||
    !record.filesModified.every((s) => typeof s === 'string')
  ) {
    throw new Error('TaskRecord.filesModified must be an array of strings');
  }

  // Ensure prohibited sensitive keys are rejected to protect privacy and security
  const prohibitedKeys = ['prompt', 'response', 'cookie', 'token', 'secret', 'password', 'key'];
  for (const key of Object.keys(record)) {
    const lower = key.toLowerCase();
    if (prohibitedKeys.some((p) => lower === p || lower.includes('token') || lower.includes('secret') || lower.includes('password'))) {
      throw new Error(`TaskRecord contains prohibited sensitive field: ${key}`);
    }
  }

  return {
    schemaVersion: record.schemaVersion === '1.0.1'
      ? '1.0.1'
      : record.schemaVersion === '1.0.0'
        ? '1.0.0'
        : '0.7.0',
    id: record.id,
    projectId: record.projectId,
    objective: record.objective,
    conductor: record.conductor,
    worker: typeof record.worker === 'string' ? record.worker : undefined,
    provider: typeof record.provider === 'string' ? record.provider : undefined,
    status: record.status as TaskOperationalStatus,
    startedAt: record.startedAt,
    updatedAt: record.updatedAt,
    completedSteps: [...record.completedSteps],
    pendingSteps: [...record.pendingSteps],
    filesModified: [...record.filesModified],
    tests: Array.isArray(record.tests) ? (record.tests as TaskTestSummary[]) : undefined,
    blockers: Array.isArray(record.blockers) ? (record.blockers as string[]) : undefined,
    resumeInstruction: typeof record.resumeInstruction === 'string' ? record.resumeInstruction : undefined,
    metadata: typeof record.metadata === 'object' && record.metadata !== null
      ? (record.metadata as Record<string, string | number | boolean>)
      : undefined,
    conductorOrder: Array.isArray(record.conductorOrder) && record.conductorOrder.every((v) => typeof v === 'string') ? [...record.conductorOrder] as string[] : undefined,
    approvedConductors: Array.isArray(record.approvedConductors) && record.approvedConductors.every((v) => typeof v === 'string') ? [...record.approvedConductors] as string[] : undefined,
    authorizedProviders: Array.isArray(record.authorizedProviders) && record.authorizedProviders.every((v) => typeof v === 'string') ? [...record.authorizedProviders] as string[] : undefined,
    allowPaidProviders: typeof record.allowPaidProviders === 'boolean' ? record.allowPaidProviders : undefined,
    officialConductor: typeof record.officialConductor === 'string' ? record.officialConductor : undefined,
    activeConductor: typeof record.activeConductor === 'string' ? record.activeConductor : undefined,
    conductorEpoch: typeof record.conductorEpoch === 'number' && Number.isInteger(record.conductorEpoch) && record.conductorEpoch >= 0
      ? record.conductorEpoch
      : undefined,
    conductorPolicyRevision: typeof record.conductorPolicyRevision === 'number' && Number.isInteger(record.conductorPolicyRevision) && record.conductorPolicyRevision >= 1
      ? record.conductorPolicyRevision
      : undefined,
    contextCapsuleId: typeof record.contextCapsuleId === 'string' ? record.contextCapsuleId : undefined,
    continuityRequired: typeof record.continuityRequired === 'boolean' ? record.continuityRequired : undefined,
  };
}
