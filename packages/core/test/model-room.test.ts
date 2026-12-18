import {describe, expect, it, vi} from 'vitest';
import {runModelRoom, type RoomParticipant, type RoomTurn} from '../src/conversation/model-room.js';
import {ProviderAdapterRegistry} from '../src/execution/provider-adapter-registry.js';
import type {HttpLlmInput} from '../src/execution/http-llm-adapter.js';

function participant(id: string) {
  const execute = vi.fn(async (input: HttpLlmInput) => ({
    text: id + ': ' + input.messages[0]?.content.split('.')[0],
    model: id + '-model',
  }));
  return {id, execute, classifyError: () => ({kind: 'rate_limited' as const})} satisfies RoomParticipant;
}

describe('sala de conversa', () => {
  it('envia propostas aos revisores e as revisões ao Codex para a decisão', async () => {
    const leader = participant('codex');
    const gemini = participant('gemini');
    const claude = participant('claude');
    const turns: RoomTurn[] = [];

    const result = await runModelRoom({
      objective: 'Escolher uma abordagem de migração', leader, contributors: [gemini, claude],
      signal: new AbortController().signal, onTurn: (turn) => turns.push(turn),
    });

    expect(result).toBe('completed');
    expect(turns).toHaveLength(6);
    expect(JSON.parse(gemini.execute.mock.calls[1]![0].messages[1]!.content)).toMatchObject({
      repliesTo: ['proposal-claude'],
      context: expect.arrayContaining([expect.objectContaining({id: 'proposal-claude', text: expect.any(String)})]),
    });
    expect(JSON.parse(leader.execute.mock.calls[1]![0].messages[1]!.content)).toMatchObject({
      repliesTo: ['review-gemini', 'review-claude'],
      context: expect.arrayContaining([expect.objectContaining({id: 'review-gemini'}), expect.objectContaining({id: 'review-claude'})]),
    });
    expect(turns.at(-1)).toMatchObject({providerId: 'codex', phase: 'decision'});
  });

  it('com dois modelos, o colaborador revisa a abertura do Codex', async () => {
    const leader = participant('codex');
    const gemini = participant('gemini');
    await expect(runModelRoom({
      objective: 'Avaliar a alternativa', leader, contributors: [gemini],
      signal: new AbortController().signal, onTurn: () => {},
    })).resolves.toBe('completed');
    expect(JSON.parse(gemini.execute.mock.calls[1]![0].messages[1]!.content).repliesTo).toEqual(['brief-codex']);
    expect(leader.execute).toHaveBeenCalledTimes(2);
  });

  it('deixa a rodada incompleta se não houver revisão', async () => {
    const leader = participant('codex');
    const claude = participant('claude');
    claude.execute.mockRejectedValueOnce(new Error('sem cota'));
    const gemini = participant('gemini');
    gemini.execute.mockResolvedValueOnce({text: 'Proposta', model: 'g'}).mockRejectedValueOnce(new Error('sem cota'));
    const turns: RoomTurn[] = [];
    const result = await runModelRoom({
      objective: 'Revisar a proposta', leader, contributors: [claude, gemini],
      signal: new AbortController().signal, onTurn: (turn) => turns.push(turn),
    });
    expect(result).toBe('incomplete');
    expect(leader.execute).toHaveBeenCalledTimes(1);
    expect(claude.execute).toHaveBeenCalledTimes(1);
    expect(turns.filter((turn) => turn.failure)).toHaveLength(2);
  });

  it('encerra a conversa se a liderança falhar ou a rodada for cancelada', async () => {
    const leader = participant('codex');
    const contributor = participant('gemini');
    const controller = new AbortController();
    const options = {
      objective: 'Validar o plano', leader, contributors: [contributor],
      signal: controller.signal, onTurn: vi.fn(),
    };
    leader.execute.mockRejectedValueOnce(new Error('sem cota'));
    await expect(runModelRoom(options)).resolves.toBe('incomplete');
    expect(contributor.execute).not.toHaveBeenCalled();
    controller.abort();
    await expect(runModelRoom(options)).resolves.toBe('cancelled');
    expect(leader.execute).toHaveBeenCalledTimes(1);
  });

  it('usa Responses para Codex e envia o limite de saída aos colaboradores', async () => {
    const registry = new ProviderAdapterRegistry();
    const requests: Array<{url: string; body: unknown}> = [];
    const fetchImpl: typeof fetch = async (url, init) => {
      requests.push({url: String(url), body: JSON.parse(String(init?.body))});
      if (String(url).endsWith('/responses')) {
        return Response.json({status: 'completed', model: 'codex-real', output: [
          {type: 'reasoning'},
          {type: 'message', content: [{type: 'output_text', text: 'Parecer'}]},
        ]});
      }
      return Response.json({modelVersion: 'gemini-real', candidates: [{content: {parts: [{text: 'Proposta'}]}}]});
    };

    const messages: HttpLlmInput['messages'] = [{role: 'user', content: 'Objetivo'}];
    const common = {enabled: true, model: 'm', apiKey: async () => 'fake-key', fetchImpl};
    const codex = registry.createHttp({...common, providerId: 'codex', transport: 'openai_responses', baseUrl: 'https://example.org/v1'});
    const gemini = registry.createHttp({...common, providerId: 'gemini', transport: 'gemini_http', baseUrl: 'https://example.org'});
    await expect(codex.execute({messages, maxTokens: 120})).resolves.toMatchObject({model: 'codex-real', text: 'Parecer'});
    await expect(gemini.execute({messages, maxTokens: 120})).resolves.toMatchObject({model: 'gemini-real', text: 'Proposta'});
    expect(requests).toMatchObject([
      {url: 'https://example.org/v1/responses', body: {input: messages, store: false, max_output_tokens: 120}},
      {url: 'https://example.org/v1beta/models/m:generateContent', body: {generationConfig: {maxOutputTokens: 120}}},
    ]);
  });
});
