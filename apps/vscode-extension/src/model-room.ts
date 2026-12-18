import {randomBytes} from 'node:crypto';
import {
  ProviderAdapterRegistry, ROOM_MAX_CONTRIBUTORS, ROOM_MAX_OBJECTIVE_LENGTH, ROOM_MAX_OUTPUT_TOKENS, runModelRoom,
  type ProviderTransport, type RoomParticipant, type RoomTurn,
} from '@gamb-maestro/core';
import * as vscode from 'vscode';
import {renderRoomHtml, roomPhaseLabels, type RoomProviderOption} from './webview/room.js';

interface RoomProvider extends RoomProviderOption {
  transport: ProviderTransport;
  baseUrl: string;
  credential: boolean;
}
const providers: readonly RoomProvider[] = [
  {id: 'codex', label: 'Codex', detail: 'OpenAI Responses API', transport: 'openai_responses', baseUrl: 'https://api.openai.com/v1', credential: true},
  {id: 'gemini', label: 'Gemini', detail: 'Google Gemini API', transport: 'gemini_http', baseUrl: 'https://generativelanguage.googleapis.com', credential: true},
  {id: 'claude', label: 'Claude', detail: 'Anthropic Messages API', transport: 'anthropic_http', baseUrl: 'https://api.anthropic.com', credential: true},
  {id: 'ollama', label: 'Ollama', detail: 'Modelo local', transport: 'ollama_http', baseUrl: 'http://127.0.0.1:11434', credential: false},
];

interface RoomSelection {
  provider: RoomProvider;
  model: string;
}

function getSelections(raw: unknown): RoomSelection[] {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > ROOM_MAX_CONTRIBUTORS + 1) {
    throw new Error('Selecione Codex e ao menos um colaborador.');
  }
  const seen = new Set<string>();
  const selections: RoomSelection[] = [];
  for (const item of raw) {
    const provider = providers.find(({id}) => id === item?.id);
    const model = typeof item?.model === 'string' ? item.model.trim() : '';
    if (!provider || seen.has(provider.id) || !/^[\w./:-]{1,120}$/.test(model)) {
      throw new Error('Confira os identificadores dos modelos selecionados.');
    }
    seen.add(provider.id);
    selections.push({provider, model});
  }
  if (selections[0]?.provider.id !== 'codex') throw new Error('Codex deve conduzir a sala.');
  return selections;
}

const failureLabels: Record<string, string> = {
  rate_limited: 'Limite de chamadas atingido.',
  quota_exhausted: 'Cota indisponível.',
  transient: 'Falha de conexão ou tempo limite.',
  fatal: 'O provedor não devolveu uma resposta completa. Confira o modelo e a credencial.',
};

export function registerModelRoom(
  context: vscode.ExtensionContext,
  getEnabled: () => Record<string, boolean>,
  secretKey: (providerId: string) => string,
): void {
  let panel: vscode.WebviewPanel | undefined;
  const registry = new ProviderAdapterRegistry();

  context.subscriptions.push(vscode.commands.registerCommand('gambMaestro.openModelRoom', () => {
    if (panel) {
      panel.reveal();
      return;
    }
    const room = vscode.window.createWebviewPanel(
      'gambMaestro.modelRoom', 'Gamb Maestro | Sala de Conversa', vscode.ViewColumn.One,
      {enableScripts: true, retainContextWhenHidden: true, localResourceRoots: []},
    );
    panel = room;

    let active: AbortController | undefined;
    let transcript: string[] = [];
    const turnLabels = new Map<string, string>();
    let disposed = false;
    const post = (message: object): void => {
      if (!disposed) void room.webview.postMessage(message);
    };
    const status = (message: string, busy = false): void => {
      post({type: 'status', message, busy, hasReport: transcript.length > 1});
    };
    const showTurn = (turn: RoomTurn): void => {
      const provider = providers.find(({id}) => id === turn.providerId);
      const label = roomPhaseLabels[turn.phase] + ' · ' + (provider?.label ?? turn.providerId);
      turnLabels.set(turn.id, label);
      const replies = turn.repliesTo.map((id) => turnLabels.get(id) ?? id);
      const meta = [turn.response?.model, replies.length ? 'Em resposta a ' + replies.join(', ') : ''].filter(Boolean).join(' · ');
      const message = turn.response?.text ?? failureLabels[turn.failure ?? 'fatal'] ?? failureLabels.fatal;
      transcript.push('## ' + label + '\n\n' + (meta ? meta + '\n\n' : '') + message);
      post({type: 'turn', label, meta, text: message, decision: turn.phase === 'decision' && Boolean(turn.response)});
    };

    room.onDidDispose(() => {
      disposed = true;
      active?.abort();
      panel = undefined;
    });

    async function collectParticipants(selections: readonly RoomSelection[]): Promise<RoomParticipant[]> {
      const enabled = getEnabled();
      return Promise.all(selections.map(async ({provider, model}) => {
        if (!enabled[provider.id]) throw new Error('Ative ' + provider.label + ' na visão geral dos provedores.');
        const key = provider.credential ? await context.secrets.get(secretKey(provider.id)) : undefined;
        if (provider.credential && !key) throw new Error('Configure a credencial de ' + provider.label + '.');
        const adapter = registry.createHttp({
          providerId: provider.id, enabled: true, transport: provider.transport, baseUrl: provider.baseUrl,
          model, apiKey: async () => key, timeoutMs: 90000,
          fetchImpl: (input, init) => fetch(input, {...init, redirect: 'error'}),
        });
        return {
          id: provider.id,
          execute: (input) => adapter.execute(input),
          classifyError: (error) => adapter.classifyError(error),
        };
      }));
    }

    async function startRound(rawObjective: unknown, rawParticipants: unknown): Promise<void> {
      if (active) return;
      const run = new AbortController();
      active = run;
      let outcome = 'Conversa interrompida.';
      try {
        const objective = typeof rawObjective === 'string' ? rawObjective.trim() : '';
        if (!objective || objective.length > ROOM_MAX_OBJECTIVE_LENGTH) throw new Error('Informe um objetivo válido.');
        const selections = getSelections(rawParticipants);
        const participants = await collectParticipants(selections);
        if (run.signal.aborted) return;
        const cloud = selections.filter(({provider}) => provider.credential).map(({provider, model}) => provider.label + ' (' + model + ')').join(', ');
        const permission = await vscode.window.showWarningMessage(
          'Autorizar esta conversa com ' + cloud + '?',
          {modal: true, detail: 'O objetivo e as mensagens compartilhadas serão enviados aos participantes. A rodada prevê até ' + (participants.length * 2) + ' chamadas, com limite de ' + ROOM_MAX_OUTPUT_TOKENS + ' tokens de saída por chamada. As APIs podem cobrar pelo uso de entrada e de saída.'},
          'Autorizar rodada',
        );
        if (run.signal.aborted) return;
        if (permission !== 'Autorizar rodada') {
          outcome = 'Rodada cancelada antes do envio.';
          return;
        }
        const stillEnabled = getEnabled();
        if (selections.some(({provider}) => !stillEnabled[provider.id])) {
          throw new Error('Um provedor foi desativado. Revise os participantes.');
        }

        transcript = ['# Ata da Sala de Conversa\n\n## Objetivo\n\n' + objective];
        turnLabels.clear();
        post({type: 'reset'});
        status('Conversa em andamento.', true);
        const result = await runModelRoom({
          objective, leader: participants[0]!, contributors: participants.slice(1), signal: run.signal, onTurn: showTurn,
        });
        outcome = result === 'completed' ? 'O Codex registrou a decisão.'
          : result === 'incomplete' ? 'Conversa incompleta. Consulte as mensagens da rodada.'
          : 'Conversa interrompida.';
        transcript.push('## Estado da rodada\n\n' + outcome);
      } catch (error) {
        outcome = error instanceof Error ? error.message : 'Não foi possível iniciar a conversa.';
      } finally {
        active = undefined;
        status(outcome);
      }
    }

    const receive = room.webview.onDidReceiveMessage(async (message: unknown) => {
      if (typeof message !== 'object' || message === null || !('type' in message)) return;
      if (message.type === 'stop') {
        active?.abort();
      } else if (message.type === 'start' && 'objective' in message && 'participants' in message) {
        await startRound(message.objective, message.participants);
      } else if (message.type === 'configure' && !active) {
        await vscode.commands.executeCommand('gambMaestro.configureProvider');
      } else if (message.type === 'report' && !active && transcript.length > 1) {
        const document = await vscode.workspace.openTextDocument({language: 'markdown', content: transcript.join('\n\n')});
        await vscode.window.showTextDocument(document, {preview: false});
      }
    });
    room.onDidDispose(() => receive.dispose());
    room.webview.html = renderRoomHtml(providers, randomBytes(24).toString('base64url'), ROOM_MAX_OBJECTIVE_LENGTH);
  }));
}
