export type MetricSource = 'official' | 'measured' | 'estimated' | 'manual';

export interface UsageEvidence {
  source: MetricSource;
  collectorId: string;
  collectorVersion: string;
  capturedAt: string;
  confidence?: number;
}

export interface UsageSample {
  providerId: string;
  modelId?: string;
  inputTokens?: number;
  cachedInputTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  quotaRemainingRatio?: number;
  evidence: UsageEvidence;
}

export interface UsageSummary {
  sampleCount: number;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  sources: MetricSource[];
}
