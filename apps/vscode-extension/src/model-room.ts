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

export interface ModelRoomController extends vscode.Disposable {
  readonly isBusy: boolean;
  mount(webview: vscode.Webview, onBack: () => void | PromiseLike<void>, onDetach?: () => void | PromiseLike<void>): void;
  unmount(): void;
}

export function createModelRoomController(
  context: vscode.ExtensionContext,
  getEnabled: () => Record<string, boolean>,
  secretKey: (providerId: string) => string,
): ModelRoomController {
    const registry = new ProviderAdapterRegistry();
    let active: AbortController | undefined;
    let transcript: string[] = [];
    const turnLabels = new Map<string, string>();
    let disposed = false;
    let mounted: vscode.Webview | undefined;
    let receive: vscode.Disposable | undefined;
    let ready = false;
    let draft = {objective: '', models: {} as Record<string, string>, selected: [] as string[]};
    let displayedTurns: object[] = [];
    let currentStatus = 'Aguardando início.';
    const post = (message: object): void => {
      if (!disposed && ready && mounted) void mounted.postMessage(message);
    };
    const status = (message: string, busy = false): void => {
      currentStatus = message;
      post({type: 'status', message, busy, hasReport: transcript.length > 1});
    };
    const restore = (): void => {
      post({type: 'restore', draft, turns: displayedTurns, message: currentStatus,
        busy: Boolean(active), hasReport: transcript.length > 1});
    };
    const saveDraft = (raw: unknown): void => {
      if (typeof raw !== 'object' || raw === null) return;
      const data = raw as Record<string, unknown>;
      if (typeof data.objective !== 'string' || !Array.isArray(data.selected) || typeof data.models !== 'object' || !data.models) return;
      const models: Record<string,string> = {};
      for (const {id} of providers) {
        const value = (data.models as Record<string,unknown>)[id];
        if (typeof value === 'string') models[id] = value.slice(0,120);
      }
      draft = {objective: data.objective.slice(0,ROOM_MAX_OBJECTIVE_LENGTH), models,
        selected: providers.filter(p=>p.id!=='codex'&&data.selected instanceof Array&&data.selected.includes(p.id)).map(p=>p.id)};
    };
    const showTurn = (turn: RoomTurn): void => {
      const provider = providers.find(({id}) => id === turn.providerId);
      const label = roomPhaseLabels[turn.phase] + ' · ' + (provider?.label ?? turn.providerId);
      turnLabels.set(turn.id, label);
      const replies = turn.repliesTo.map((id) => turnLabels.get(id) ?? id);
      const meta = [turn.response?.model, replies.length ? 'Em resposta a ' + replies.join(', ') : ''].filter(Boolean).join(' · ');
      const message = turn.response?.text ?? failureLabels[turn.failure ?? 'fatal'] ?? failureLabels.fatal;
      transcript.push('## ' + label + '\n\n' + (meta ? meta + '\n\n' : '') + message);
      const displayed = {type: 'turn', label, meta, text: message, decision: turn.phase === 'decision' && Boolean(turn.response)};
      displayedTurns.push(displayed);
      post(displayed);
    };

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
      status('Aguardando confirmação.', true);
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
        displayedTurns = [];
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

    const unmount = (): void => {
      ready = false;
      receive?.dispose();
      receive = undefined;
      mounted = undefined;
    };
    return {
      get isBusy() { return Boolean(active); },
      mount(webview, onBack, onDetach) {
        if (disposed) return;
        unmount();
        mounted = webview;
        receive = webview.onDidReceiveMessage(async (message: unknown) => {
          if (typeof message !== 'object' || message === null || !('type' in message) || mounted!==webview) return;
          const payload = message as Record<string,unknown>;
          if (message.type === 'room-ready') {
            ready = true;
            restore();
          } else if (message.type === 'room-draft') {
            saveDraft(payload.draft);
          } else if (message.type === 'room-back-dashboard') {
            saveDraft(payload.draft);
            unmount();
            await onBack();
          } else if (message.type === 'detach-room' && onDetach) {
            saveDraft(payload.draft);
            unmount();
            await onDetach();
          } else if (message.type === 'room-stop') {
            active?.abort();
          } else if (message.type === 'room-start') {
            saveDraft(payload.draft);
            await startRound(payload.objective, payload.participants);
          } else if (message.type === 'room-configure' && !active) {
            await vscode.commands.executeCommand('gambMaestro.configureProvider');
          } else if (message.type === 'room-report' && !active && transcript.length > 1) {
            const document = await vscode.workspace.openTextDocument({language: 'markdown', content: transcript.join('\n\n')});
            await vscode.window.showTextDocument(document, {preview: false});
          }
        });
        webview.html = renderRoomHtml(providers, randomBytes(24).toString('base64url'), ROOM_MAX_OBJECTIVE_LENGTH, Boolean(onDetach));
      },
      unmount,
      dispose() { disposed = true; unmount(); active?.abort(); },
    };
}
// Compatibility for host code migrating to an embedded panel; no second tab is registered.
export const registerModelRoom = createModelRoomController;
