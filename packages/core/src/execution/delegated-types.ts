import { TaskTestSummary } from './task-record.js';
import type {ProviderTransport} from '../providers/catalog.js';

export interface TaskScope {
  /**
   * Relative paths or glob patterns that this task is allowed to inspect or modify.
   */
  readonly allowedPaths: string[];

  /**
   * Paths or patterns strictly forbidden from being read or written.
   * e.g. dot-env files, .git directory, credentials, secrets.
   */
  readonly forbiddenPatterns?: string[];
}

export interface TaskBudget {
  /**
   * Maximum allowed attempts for this task before it is marked blocked/failed.
   */
  readonly maxAttempts?: number;

  /**
   * Maximum duration in milliseconds for each step or unit of work.
   */
  readonly timeoutMs?: number;
}

export interface TaskLease {
  readonly leaseId: string;
  readonly taskId: string;
  readonly workspacePath: string;
  readonly providerId: string;
  readonly acquiredAt: string;
  readonly expiresAt: string;
}

export interface FileDiff {
  readonly relativePath: string;
  readonly kind: 'created' | 'modified' | 'deleted';
  readonly originalContent?: string;
  readonly proposedContent?: string;
  readonly addedLines: number;
  readonly deletedLines: number;
}

export interface StagedDiffSummary {
  readonly files: FileDiff[];
  readonly totalFilesChanged: number;
  readonly totalLinesAdded: number;
  readonly totalLinesDeleted: number;
}

export interface DelegatedStep {
  readonly id: string;
  readonly description: string;
  readonly targetFiles: string[];
  readonly action: 'create' | 'modify' | 'delete' | 'verify';
}

export interface DelegatedWorkUnit {
  readonly taskId: string;
  readonly projectId: string;
  readonly objective: string;
  readonly conductor: string;
  readonly conductorPolicy?: {
    readonly orderedProviderIds: string[];
    readonly approvedProviderIds: string[];
    readonly allowAutomaticPromotion: boolean;
  };
  readonly providerId: string;
  readonly authorizedProviderIds?: string[];
  readonly allowPaidProviders?: boolean;
  readonly transport?: ProviderTransport;
  readonly allowedTransports?: ProviderTransport[];
  readonly workspacePath: string;
  readonly scope: TaskScope;
  readonly budget: TaskBudget;
  readonly steps: DelegatedStep[];
}

export interface ConductorReviewResult {
  readonly approved: boolean;
  readonly reason?: string;
  readonly feedback?: string;
}

export interface DelegatedCycleResult {
  readonly taskId: string;
  readonly status: 'completed' | 'paused' | 'failed' | 'rejected';
  readonly reason?: string;
  readonly conductorAccepted: boolean;
  readonly completedSteps: string[];
  readonly pendingSteps: string[];
  readonly filesModified: string[];
  readonly diffSummary?: StagedDiffSummary;
  readonly tests?: TaskTestSummary[];
  readonly durationMs: number;
}
