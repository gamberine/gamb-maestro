import type {MetricSource} from '../usage/types.js';

export interface ContextFileReference {
  path: string;
  contentHash: string;
  purpose: string;
  relevantSections?: string[];
  validatedAt: string;
}

export interface ContextCapsule {
  schemaVersion: '1.0.1';
  capsuleId: string;
  taskId: string;
  projectId: string;
  sequence: number;
  parentCapsuleId?: string;
  objective: string;
  acceptanceCriteria: string[];
  activeConstraints: string[];
  decisions: string[];
  completedSteps: string[];
  activeStep?: string;
  pendingSteps: string[];
  nextAction: string;
  sourceState?: {gitHead?: string; branch?: string; dirtyStateHash?: string};
  files: ContextFileReference[];
  validations: string[];
  blockers: string[];
  errorKnowledgeRefs: string[];
  providerLineage: string[];
  estimatedTokens: number;
  invalidationKeys: string[];
  createdAt: string;
}

export interface ContextEnvelope {
  taskId: string;
  executionId: string;
  capsuleId: string;
  objective: string;
  currentStep: string;
  acceptanceCriteria: string[];
  constraints: string[];
  selectedReferences: ContextFileReference[];
  failedStrategiesToAvoid: string[];
  expectedOutput: string;
  estimatedTokens: number;
}

export type ContextBudgetStatus =
  | 'safe_to_start'
  | 'split_required'
  | 'route_required'
  | 'hold';

export interface ContextBudgetRequest {
  contextWindowTokens: number;
  envelopeTokens: number;
  reservedOutputTokens: number;
  reservedReasoningTokens: number;
  reservedContinuityTokens: number;
  quotaRemainingRatio?: number;
  evidenceSource: MetricSource;
}

export interface ContextBudgetDecision {
  status: ContextBudgetStatus;
  confidence: 'bounded' | 'likely' | 'unknown';
  reason:
    | 'within_budget'
    | 'context_too_large'
    | 'critical_quota'
    | 'reserve_quota'
    | 'measurement_unavailable';
  availableInputTokens: number;
  requiredTokens: number;
}

export interface ErrorKnowledgeEntry {
  schemaVersion: '1.0.1';
  errorId: string;
  fingerprint: string;
  projectId: string;
  operation: string;
  environment: string;
  failureClass: string;
  symptom: string;
  sanitizedEvidence: string[];
  failedStrategyHash: string;
  failedStrategySummary: string;
  causeConfidence: number;
  lesson: string;
  prohibitedRetry: string;
  nextStrategyConstraints: string[];
  cleanupVerified: boolean;
  status: 'active' | 'superseded' | 'resolved' | 'archived';
  firstSeenAt: string;
  lastSeenAt: string;
}
