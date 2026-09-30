import {describe, expect, it} from 'vitest';
import {summarizeUsage} from '../src/usage/summarize.js';

describe('summarizeUsage', () => {
  it('mantém rastreáveis as origens das métricas', () => {
    expect(summarizeUsage([
      {
        providerId: 'codex',
        inputTokens: 100,
        cachedInputTokens: 40,
        outputTokens: 20,
        evidence: {
          source: 'measured',
          collectorId: 'test',
          collectorVersion: '1',
          capturedAt: '2026-09-04T12:00:00.000Z',
        },
      },
      {
        providerId: 'antigravity',
        outputTokens: 30,
        evidence: {
          source: 'official',
          collectorId: 'test',
          collectorVersion: '1',
          capturedAt: '2026-09-04T12:01:00.000Z',
        },
      },
    ])).toMatchObject({
      sampleCount: 2,
      inputTokens: 100,
      cachedInputTokens: 40,
      outputTokens: 50,
      sources: ['measured', 'official'],
    });
  });
});
