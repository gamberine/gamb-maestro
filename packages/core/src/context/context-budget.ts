import type {ContextBudgetDecision, ContextBudgetRequest} from './types.js';

function validNonNegative(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

export function decideContextBudget(request: ContextBudgetRequest): ContextBudgetDecision {
  const values = [
    request.contextWindowTokens,
    request.envelopeTokens,
    request.reservedOutputTokens,
    request.reservedReasoningTokens,
    request.reservedContinuityTokens,
  ];
  if (!values.every(validNonNegative) || request.contextWindowTokens === 0) {
    throw new Error('context_budget_values_invalid');
  }

  const reserved = request.reservedOutputTokens
    + request.reservedReasoningTokens
    + request.reservedContinuityTokens;
  const availableInputTokens = Math.max(0, request.contextWindowTokens - reserved);
  const requiredTokens = request.envelopeTokens + reserved;
  const sourceReliable = request.evidenceSource === 'official' || request.evidenceSource === 'measured';

  if (request.quotaRemainingRatio == null) {
    return {
      status: 'hold',
      confidence: 'unknown',
      reason: 'measurement_unavailable',
      availableInputTokens,
      requiredTokens,
    };
  }
  if (!Number.isFinite(request.quotaRemainingRatio)
    || request.quotaRemainingRatio < 0
    || request.quotaRemainingRatio > 1) {
    throw new Error('context_budget_quota_ratio_invalid');
  }
  if (request.quotaRemainingRatio <= 0.02) {
    return {status: 'hold', confidence: sourceReliable ? 'bounded' : 'likely', reason: 'critical_quota', availableInputTokens, requiredTokens};
  }
  if (request.quotaRemainingRatio <= 0.05) {
    return {status: 'route_required', confidence: sourceReliable ? 'bounded' : 'likely', reason: 'reserve_quota', availableInputTokens, requiredTokens};
  }
  if (request.envelopeTokens > availableInputTokens || request.envelopeTokens > availableInputTokens * 0.75) {
    return {status: 'split_required', confidence: sourceReliable ? 'bounded' : 'likely', reason: 'context_too_large', availableInputTokens, requiredTokens};
  }
  return {status: 'safe_to_start', confidence: sourceReliable ? 'bounded' : 'likely', reason: 'within_budget', availableInputTokens, requiredTokens};
}
