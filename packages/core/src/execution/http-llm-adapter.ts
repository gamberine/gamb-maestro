import type {ProviderAdapter, ProviderFailureKind, RetryHint} from './types.js';

export type HttpLlmProtocol = 'openai' | 'openai_responses' | 'anthropic' | 'gemini' | 'ollama';

export interface HttpLlmInput {
  messages: Array<{role: 'system' | 'user' | 'assistant'; content: string}>;
  signal?: AbortSignal;
  maxTokens?: number;
}

export interface HttpLlmOutput {
  text: string;
  model: string;
  usage?: {inputTokens?: number; outputTokens?: number};
}

export interface HttpLlmAdapterOptions {
  id: string;
  enabled: boolean;
  protocol: HttpLlmProtocol;
  baseUrl: string;
  model: string;
  apiKey?: () => Promise<string | undefined>;
  credentialRequired?: boolean;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class HttpProviderError extends Error {
  constructor(message: string, readonly status?: number, readonly retryAfterMs?: number) {
    super(message);
    this.name = 'HttpProviderError';
  }
}

function trimSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function endpoint(protocol: HttpLlmProtocol, baseUrl: string, model: string): string {
  const base = trimSlash(baseUrl);
  if (protocol === 'anthropic') return `${base}/v1/messages`;
  if (protocol === 'gemini') return `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  if (protocol === 'ollama') return `${base}/api/chat`;
  if (protocol === 'openai_responses') return `${base}/responses`;
  return `${base}/chat/completions`;
}

function responseText(protocol: HttpLlmProtocol, body: any): string {
  if (protocol === 'openai_responses') {
    if (body?.status !== 'completed') return '';
    const output = body?.output as Array<{type: string; content?: Array<{type: string; text?: string}>}> | undefined;
    return output?.filter(item => item.type === 'message')
      .flatMap(item => item.content ?? [])
      .filter(part => part.type === 'output_text')
      .map(part => part.text ?? '')
      .join('\n') ?? '';
  }
  if (protocol === 'anthropic') return body?.content?.[0]?.text ?? '';
  if (protocol === 'gemini') return body?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (protocol === 'ollama') return body?.message?.content ?? '';
  return body?.choices?.[0]?.message?.content ?? '';
}

export class HttpLlmAdapter implements ProviderAdapter<HttpLlmInput, HttpLlmOutput> {
  readonly id: string;
  readonly enabled: boolean;
  private readonly options: HttpLlmAdapterOptions;
  private readonly fetchImpl: typeof fetch;

  constructor(options: HttpLlmAdapterOptions) {
    const parsed = new URL(options.baseUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('Provider endpoint must use HTTP or HTTPS.');
    this.options = options;
    this.id = options.id;
    this.enabled = options.enabled;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async healthCheck(signal?: AbortSignal): Promise<boolean> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Math.min(this.options.timeoutMs ?? 30000, 3000));
    const combined = signal ?? controller.signal;
    try {
      const base = trimSlash(this.options.baseUrl);
      const url = this.options.protocol === 'ollama' ? `${base}/api/version` : `${base}/models`;
      const response = await this.fetchImpl(url, {method: 'GET', signal: combined});
      return response.ok;
    } catch {
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }

  async execute(input: HttpLlmInput): Promise<HttpLlmOutput> {
    if (!this.enabled) throw new HttpProviderError('Provider disabled.');
    input.signal?.throwIfAborted();
    const apiKey = await this.options.apiKey?.();
    input.signal?.throwIfAborted();
    const credentialRequired = this.options.credentialRequired
      ?? !['ollama', 'llamafile'].includes(this.id);
    if (credentialRequired && !apiKey) throw new HttpProviderError('Provider credential is not configured.', 401);

    const controller = new AbortController();
    const abort = () => controller.abort();
    input.signal?.addEventListener('abort', abort, {once: true});
    const timeout = setTimeout(abort, this.options.timeoutMs ?? 30000);
    try {
      const headers: Record<string, string> = {'content-type': 'application/json'};
      if (apiKey && this.options.protocol === 'anthropic') {
        headers['x-api-key'] = apiKey;
        headers['anthropic-version'] = '2023-06-01';
      } else if (apiKey && this.options.protocol === 'gemini') {
        headers['x-goog-api-key'] = apiKey;
      } else if (apiKey) {
        headers.authorization = `Bearer ${apiKey}`;
      }
      const messages = input.messages.map((message) => ({role: message.role, content: message.content}));
      let body: unknown = {model: this.options.model, messages, stream: false};
      if (this.options.protocol === 'anthropic') body = {model: this.options.model, max_tokens: input.maxTokens ?? 2048, messages: messages.filter((m) => m.role !== 'system'), system: messages.find((m) => m.role === 'system')?.content};
      if (this.options.protocol === 'gemini') body = {contents: messages.filter((m) => m.role !== 'system').map((m) => ({role: m.role === 'assistant' ? 'model' : 'user', parts: [{text: m.content}]})), systemInstruction: messages.find((m) => m.role === 'system') ? {parts: [{text: messages.find((m) => m.role === 'system')!.content}]} : undefined};
      if (this.options.protocol === 'openai_responses') {
        body = {model: this.options.model, input: messages, max_output_tokens: input.maxTokens, store: false};
      }
      if (this.options.protocol === 'gemini' && input.maxTokens !== undefined) {
        body = {...(body as object), generationConfig: {maxOutputTokens: input.maxTokens}};
      }
      if (this.options.protocol === 'ollama' && input.maxTokens !== undefined) {
        body = {...(body as object), options: {num_predict: input.maxTokens}};
      }
      const response = await this.fetchImpl(endpoint(this.options.protocol, this.options.baseUrl, this.options.model), {method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal});
      if (!response.ok) {
        const retryAfter = Number(response.headers.get('retry-after'));
        throw new HttpProviderError(`Provider returned HTTP ${response.status}.`, response.status, Number.isFinite(retryAfter) ? retryAfter * 1000 : undefined);
      }
      const payload = await response.json() as any;
      const text = responseText(this.options.protocol, payload);
      if (!text) throw new HttpProviderError('Provider returned an empty response.');
      return {
        text, model: payload?.model ?? payload?.modelVersion ?? this.options.model,
        usage: {
          inputTokens: payload?.usage?.prompt_tokens ?? payload?.usage?.input_tokens ?? payload?.usageMetadata?.promptTokenCount ?? payload?.prompt_eval_count,
          outputTokens: payload?.usage?.completion_tokens ?? payload?.usage?.output_tokens ?? payload?.usageMetadata?.candidatesTokenCount ?? payload?.eval_count,
        },
      };
    } finally {
      clearTimeout(timeout);
      input.signal?.removeEventListener('abort', abort);
    }
  }

  classifyError(error: unknown): {kind: ProviderFailureKind; retry?: RetryHint; message: string} {
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof HttpProviderError) {
      if (error.status === 429) return {kind: 'rate_limited', retry: {retryAfterMs: error.retryAfterMs}, message};
      if (error.status === 402) return {kind: 'quota_exhausted', message};
      if (error.status != null && error.status >= 500) return {kind: 'transient', retry: {retryAfterMs: 5000}, message};
    }
    if (/abort|timeout|ECONN|fetch failed/i.test(message)) return {kind: 'transient', retry: {retryAfterMs: 5000}, message};
    return {kind: 'fatal', message};
  }
}
