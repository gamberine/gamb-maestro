import type {ContextCapsule, ContextEnvelope, ErrorKnowledgeEntry} from './types.js';

const SECRET_PATTERNS: Array<[RegExp, string]> = [
  [/(\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|token|password|senha|secret|authorization)\b\s*[:=]\s*)[^\s,;]+/gi, '$1[REMOVIDO]'],
  [/\bbearer\s+[a-z0-9._~+\/-]+=*/gi, 'Bearer [REMOVIDO]'],
  [/\b(?:sk|ghp|glpat)-[a-z0-9_-]{12,}\b/gi, '[SEGREDO REMOVIDO]'],
];

export function sanitizeContextText(value: string, maxLength = 2_000): string {
  let sanitized = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').trim();
  for (const [pattern, replacement] of SECRET_PATTERNS) sanitized = sanitized.replace(pattern, replacement);
  return sanitized.slice(0, maxLength);
}

function estimateTokens(value: unknown): number {
  return Math.ceil(JSON.stringify(value).length / 4);
}

export function buildContextEnvelope(input: {
  capsule: ContextCapsule;
  executionId: string;
  currentStep?: string;
  expectedOutput: string;
  errorKnowledge?: readonly ErrorKnowledgeEntry[];
  maxReferences?: number;
}): ContextEnvelope {
  const currentStep = sanitizeContextText(input.currentStep ?? input.capsule.activeStep ?? input.capsule.nextAction, 500);
  const expectedOutput = sanitizeContextText(input.expectedOutput, 500);
  if (!input.executionId.trim() || !currentStep || !expectedOutput) throw new Error('context_envelope_input_invalid');

  const maxReferences = Math.max(0, Math.min(input.maxReferences ?? 12, 50));
  const selectedReferences = input.capsule.files.slice(0, maxReferences).map((reference) => ({
    ...reference,
    path: sanitizeContextText(reference.path, 500),
    purpose: sanitizeContextText(reference.purpose, 500),
    relevantSections: reference.relevantSections?.map((section) => sanitizeContextText(section, 300)),
  }));
  const failedStrategiesToAvoid = (input.errorKnowledge ?? [])
    .filter((entry) => entry.status === 'active')
    .map((entry) => sanitizeContextText(entry.prohibitedRetry || entry.failedStrategySummary, 500))
    .filter(Boolean);

  const envelopeWithoutEstimate = {
    taskId: input.capsule.taskId,
    executionId: sanitizeContextText(input.executionId, 200),
    capsuleId: input.capsule.capsuleId,
    objective: sanitizeContextText(input.capsule.objective),
    currentStep,
    acceptanceCriteria: input.capsule.acceptanceCriteria.map((item) => sanitizeContextText(item, 500)),
    constraints: input.capsule.activeConstraints.map((item) => sanitizeContextText(item, 500)),
    selectedReferences,
    failedStrategiesToAvoid,
    expectedOutput,
  };
  return {...envelopeWithoutEstimate, estimatedTokens: estimateTokens(envelopeWithoutEstimate)};
}

export function renderContextEnvelope(envelope: ContextEnvelope): string {
  return [
    'CONTEXTO INCREMENTAL GAMB MAESTRO',
    'Use somente esta cápsula e as referências selecionadas. Não releia a conversa completa sem uma chave de invalidação explícita.',
    JSON.stringify(envelope),
  ].join('\n');
}
