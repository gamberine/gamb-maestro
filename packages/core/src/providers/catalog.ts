export type ProviderCostClass = 'included' | 'free_tier' | 'paid_api' | 'local';
export type IntegrationTrust = 'official' | 'documented' | 'experimental';
export type ProviderRole = 'conductor' | 'planner' | 'worker' | 'reviewer';
export type ProviderCapability =
  | 'planning'
  | 'coding'
  | 'review'
  | 'long_context'
  | 'background'
  | 'design';
export type ProviderTransport =
  | 'native'
  | 'cli'
  | 'openai_http'
  | 'openai_responses'
  | 'anthropic_http'
  | 'gemini_http'
  | 'ollama_http'
  | 'mcp';
export type ProviderRisk = 'low' | 'medium' | 'high' | 'critical';

export interface ProviderDescriptor {
  id: string;
  label: string;
  roles: ProviderRole[];
  capabilities: ProviderCapability[];
  costClass: ProviderCostClass;
  trust: IntegrationTrust;
  priority: number;
  defaultEnabled?: boolean;
  transports?: ProviderTransport[];
  requirements?: string[];
  origin?: string;
  risk?: ProviderRisk;
  note: string;
  /** @deprecated Use ProviderRuntimeConfig.enabled. */
  enabled?: boolean;
}

export interface ProviderRuntimeConfig {
  providerId: string;
  registered: boolean;
  configured: boolean;
  available: boolean;
  enabled: boolean;
  authorized: boolean;
  healthy: boolean;
  transport?: ProviderTransport;
  evidence: 'official' | 'measured' | 'manual';
  detail?: string;
  quotaRemainingRatio?: number;
  cooldownUntil?: string;
}

export const INITIAL_PROVIDER_CATALOG: readonly ProviderDescriptor[] = [
  {
    id: 'codex', label: 'Codex',
    roles: ['conductor', 'planner', 'worker', 'reviewer'],
    capabilities: ['planning', 'coding', 'review', 'long_context'],
    costClass: 'included', trust: 'official', priority: 100, defaultEnabled: true,
    transports: ['native', 'openai_responses'], requirements: ['Codex autenticado', 'Chave OpenAI para a sala'], origin: 'OpenAI', risk: 'medium',
    note: 'Condutor padrão; também pode atuar como executor sob outro condutor aprovado.',
  },
  {
    id: 'google-antigravity', label: 'Google Antigravity',
    roles: ['conductor', 'worker', 'reviewer'],
    capabilities: ['planning', 'coding', 'review', 'long_context', 'background'],
    costClass: 'free_tier', trust: 'official', priority: 90, defaultEnabled: true,
    transports: ['cli'], requirements: ['CLI agy ou extensão oficial'], origin: 'Google', risk: 'medium',
    note: 'Segundo condutor padrão; promoção depende da sucessão aprovada para a tarefa.',
  },
  {
    id: 'cursor', label: 'Cursor',
    roles: ['conductor', 'worker', 'reviewer'],
    capabilities: ['planning', 'coding', 'review', 'long_context'],
    costClass: 'free_tier', trust: 'documented', priority: 85, defaultEnabled: true,
    transports: ['cli'], requirements: ['Cursor CLI autenticada', 'Cota gratuita comprovada'], origin: 'Cursor', risk: 'medium',
    note: 'Após Antigravity; somente cota gratuita confirmada, sem API paga ou fallback automático.',
  },
  {
    id: 'claude', label: 'Claude',
    roles: ['conductor', 'planner', 'worker', 'reviewer'],
    capabilities: ['planning', 'coding', 'review', 'long_context', 'background'],
    costClass: 'paid_api', trust: 'official', priority: 80, defaultEnabled: false,
    transports: ['cli', 'anthropic_http'], requirements: ['Claude CLI ou chave Anthropic'], origin: 'Anthropic', risk: 'high',
    note: 'Condutor promovível e worker; API paga requer autorização explícita por tarefa.',
  },
  {
    id: 'ollama', label: 'Ollama', roles: ['worker'],
    capabilities: ['coding', 'long_context', 'background'],
    costClass: 'local', trust: 'official', priority: 75, defaultEnabled: true,
    transports: ['ollama_http', 'openai_http'], requirements: ['Servidor local em 127.0.0.1:11434'], origin: 'Ollama', risk: 'low',
    note: 'Inferência local; modelo padrão observado: qwen2.5-coder:7b.',
  },
  {
    id: 'llamafile', label: 'llamafile', roles: ['worker'],
    capabilities: ['coding', 'long_context'], costClass: 'local', trust: 'experimental',
    priority: 70, defaultEnabled: false, transports: ['openai_http'],
    requirements: ['Servidor local em 127.0.0.1:8080'], origin: 'Mozilla AI', risk: 'medium',
    note: 'Provider local opcional; o Maestro não baixa nem inicia executáveis ou modelos.',
  },
  {
    id: 'deepseek', label: 'DeepSeek', roles: ['worker'],
    capabilities: ['coding', 'long_context', 'background'], costClass: 'paid_api', trust: 'official',
    priority: 60, defaultEnabled: false, transports: ['openai_http', 'ollama_http'],
    requirements: ['Modelo Ollama ou chave DeepSeek'], origin: 'DeepSeek', risk: 'high',
    note: 'Transportes local e API são escolhidos explicitamente, sem fallback silencioso.',
  },
  {
    id: 'gemini', label: 'Gemini API', roles: ['worker', 'reviewer'],
    capabilities: ['coding', 'review', 'long_context', 'design'], costClass: 'free_tier', trust: 'official',
    priority: 58, defaultEnabled: false, transports: ['gemini_http'],
    requirements: ['Chave Google AI restrita'], origin: 'Google AI', risk: 'high',
    note: 'Provider distinto do Antigravity; custo e quota dependem da conta configurada.',
  },
  {
    id: 'glm', label: 'GLM', roles: ['worker'],
    capabilities: ['coding', 'long_context', 'background'], costClass: 'free_tier', trust: 'experimental',
    priority: 50, defaultEnabled: false, transports: ['openai_http'],
    requirements: ['Chave GLM no SecretStorage'], origin: 'Zhipu AI', risk: 'high',
    note: 'Ativação exige chave protegida e autorização explícita.',
  },
  {
    id: 'copilot', label: 'GitHub Copilot', roles: ['worker', 'reviewer'],
    capabilities: ['coding', 'review'], costClass: 'included', trust: 'experimental',
    priority: 45, defaultEnabled: false, transports: ['native'],
    requirements: ['Extensão, autenticação e licença comprovadas'], origin: 'GitHub', risk: 'medium',
    note: 'Visível, mas indisponível até existir canal oficial comprovado para o Maestro.',
  },
  {
    id: 'hermes', label: 'Hermes', roles: ['worker'],
    capabilities: ['long_context', 'background'], costClass: 'local', trust: 'experimental',
    priority: 40, defaultEnabled: false, transports: ['cli'],
    requirements: ['CLI Hermes comprovada'], origin: 'Nous Research', risk: 'medium',
    note: 'Permanece experimental e desativado até prova atual do runtime.',
  },
];

export function defaultRuntimeConfig(provider: ProviderDescriptor): ProviderRuntimeConfig {
  return {
    providerId: provider.id,
    registered: true,
    configured: provider.id === 'codex' || provider.id === 'google-antigravity' || provider.id === 'ollama',
    available: false,
    enabled: provider.defaultEnabled ?? provider.enabled ?? false,
    authorized: false,
    healthy: false,
    transport: provider.transports?.[0],
    evidence: 'manual',
  };
}
