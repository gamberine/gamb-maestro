import {HttpLlmAdapter, type HttpLlmAdapterOptions} from './http-llm-adapter.js';
import type {ProviderAdapter} from './types.js';
import {
  INITIAL_PROVIDER_CATALOG,
  type ProviderDescriptor,
  type ProviderTransport,
} from '../providers/catalog.js';

export interface HttpProviderAdapterConfig {
  providerId: string;
  transport: ProviderTransport;
  enabled: boolean;
  baseUrl: string;
  model: string;
  apiKey?: () => Promise<string | undefined>;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const HTTP_PROTOCOLS = {
  openai_http: 'openai',
  anthropic_http: 'anthropic',
  gemini_http: 'gemini',
  ollama_http: 'ollama',
} as const;

type HttpTransport = keyof typeof HTTP_PROTOCOLS;

export class ProviderAdapterRegistry {
  private readonly providers: Map<string, ProviderDescriptor>;

  constructor(providers: readonly ProviderDescriptor[] = INITIAL_PROVIDER_CATALOG) {
    this.providers = new Map(providers.map((provider) => [provider.id, provider]));
  }

  createHttp(config: HttpProviderAdapterConfig): ProviderAdapter {
    const descriptor = this.providers.get(config.providerId);
    if (!descriptor) throw new Error(`Unknown provider: ${config.providerId}`);
    if (!(config.transport in HTTP_PROTOCOLS)) {
      throw new Error(`Transport is not supported by the HTTP adapter: ${config.transport}`);
    }
    if (!descriptor.transports?.includes(config.transport)) {
      throw new Error(`Transport ${config.transport} is not declared for provider ${config.providerId}`);
    }

    const options: HttpLlmAdapterOptions = {
      id: config.providerId,
      enabled: config.enabled,
      protocol: HTTP_PROTOCOLS[config.transport as HttpTransport],
      baseUrl: config.baseUrl,
      model: config.model,
      apiKey: config.apiKey,
      credentialRequired: config.transport !== 'ollama_http'
        && !(config.providerId === 'llamafile' && config.transport === 'openai_http'),
      timeoutMs: config.timeoutMs,
      fetchImpl: config.fetchImpl,
    };
    return new HttpLlmAdapter(options);
  }
}
