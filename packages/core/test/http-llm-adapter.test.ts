import {describe, expect, it, vi} from 'vitest';
import {HttpLlmAdapter} from '../src/index.js';

describe('HttpLlmAdapter', () => {
  it('executa protocolo OpenAI compatível sem expor segredo', async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>).authorization).toBe('Bearer secret-test');
      return new Response(JSON.stringify({model: 'test', choices: [{message: {content: 'ok'}}]}), {status: 200, headers: {'content-type': 'application/json'}});
    }) as unknown as typeof fetch;
    const adapter = new HttpLlmAdapter({id: 'deepseek', enabled: true, protocol: 'openai', baseUrl: 'https://example.invalid/v1', model: 'test', apiKey: async () => 'secret-test', fetchImpl});
    await expect(adapter.execute({messages: [{role: 'user', content: 'teste'}]})).resolves.toMatchObject({text: 'ok'});
  });

  it('bloqueia credencial ausente e classifica rate limit', async () => {
    const adapter = new HttpLlmAdapter({id: 'glm', enabled: true, protocol: 'openai', baseUrl: 'https://example.invalid/v1', model: 'glm'});
    await expect(adapter.execute({messages: [{role: 'user', content: 'teste'}]})).rejects.toThrow('credential');
    expect(adapter.classifyError({message: '429'}).kind).toBe('fatal');
  });
});
