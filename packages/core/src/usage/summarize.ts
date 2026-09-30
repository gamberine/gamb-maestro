import type {UsageSample, UsageSummary} from './types.js';

function nonNegative(value: number | undefined): number {
  if (value == null) return 0;
  if (!Number.isFinite(value) || value < 0) {
    throw new Error('usage_token_value_must_be_non_negative');
  }
  return value;
}

export function summarizeUsage(samples: readonly UsageSample[]): UsageSummary {
  const sources = new Set<UsageSummary['sources'][number]>();
  const summary: UsageSummary = {
    sampleCount: samples.length,
    inputTokens: 0,
    cachedInputTokens: 0,
    outputTokens: 0,
    reasoningTokens: 0,
    sources: [],
  };

  for (const sample of samples) {
    const confidence = sample.evidence.confidence;
    if (confidence != null && (confidence < 0 || confidence > 1)) {
      throw new Error('usage_confidence_must_be_between_zero_and_one');
    }
    summary.inputTokens += nonNegative(sample.inputTokens);
    summary.cachedInputTokens += nonNegative(sample.cachedInputTokens);
    summary.outputTokens += nonNegative(sample.outputTokens);
    summary.reasoningTokens += nonNegative(sample.reasoningTokens);
    sources.add(sample.evidence.source);
  }

  summary.sources = [...sources].sort();
  return summary;
}
