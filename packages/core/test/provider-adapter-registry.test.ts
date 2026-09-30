import {describe, expect, it, vi} from 'vitest';
import {HttpLlmAdapter, ProviderAdapterRegistry} from '../src/index.js';

describe('ProviderAdapterRegistry', () => {
  it('cria adapter executável usando o transporte declarado pelo provider', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({message: {content: 'local ok'}, model: 'qwen'}), {status: 200})) as unknown as typeof fetch;
    const adapter = new ProviderAdapterRegistry().createHttp({
      providerId: 'ollama', transport: 'ollama_http', enabled: true,
      baseUrl: 'http://127.0.0.1:11434', model: 'qwen', fetchImpl,
    }) as HttpLlmAdapter;

    await expect(adapter.execute({messages: [{role: 'user', content: 'teste'}]})).resolves.toMatchObject({text: 'local ok'});
  });

  it('rejeita transporte não declarado e provider desconhecido', () => {
    const registry = new ProviderAdapterRegistry();
    expect(() => registry.createHttp({providerId: 'glm', transport: 'ollama_http', enabled: true, baseUrl: 'http://127.0.0.1:11434', model: 'x'})).toThrow('not declared');
    expect(() => registry.createHttp({providerId: 'unknown', transport: 'openai_http', enabled: true, baseUrl: 'https://example.invalid/v1', model: 'x'})).toThrow('Unknown provider');
  });

  it('permite DeepSeek local por Ollama sem confundir com a API paga', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({message: {content: 'deepseek local'}}), {status: 200})) as unknown as typeof fetch;
    const adapter = new ProviderAdapterRegistry().createHttp({
      providerId: 'deepseek', transport: 'ollama_http', enabled: true,
      baseUrl: 'http://127.0.0.1:11434', model: 'deepseek-r1', fetchImpl,
    }) as HttpLlmAdapter;
    await expect(adapter.execute({messages: [{role: 'user', content: 'teste'}]})).resolves.toMatchObject({text: 'deepseek local'});
  });
});
