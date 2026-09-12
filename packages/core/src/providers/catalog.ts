export type ProviderCostClass = 'included' | 'free_tier' | 'paid_api' | 'local';
export type IntegrationTrust = 'official' | 'documented' | 'experimental';
export type ProviderRole = 'conductor' | 'planner' | 'worker' | 'reviewer';
export type ProviderCapability =
  | 'planning'
  | 'coding'
  | 'review'
  | 'long_context'
  | 'background';

export interface ProviderDescriptor {
  id: string;
  label: string;
  roles: ProviderRole[];
  capabilities: ProviderCapability[];
  costClass: ProviderCostClass;
  trust: IntegrationTrust;
  priority: number;
  enabled: boolean;
  note: string;
}

export const INITIAL_PROVIDER_CATALOG: readonly ProviderDescriptor[] = [
  {
    id: 'codex',
    label: 'Codex',
    roles: ['conductor', 'planner', 'reviewer'],
    capabilities: ['planning', 'coding', 'review'],
    costClass: 'included',
    trust: 'official',
    priority: 100,
    enabled: true,
    note: 'Condutor do Maestro; execução pelo plano configurado no Codex.'
  },
  {
    id: 'google-antigravity',
    label: 'Google Antigravity',
    roles: ['worker', 'reviewer'],
    capabilities: ['coding', 'review', 'long_context', 'background'],
    costClass: 'free_tier',
    trust: 'official',
    priority: 90,
    enabled: true,
    note: 'Adapter oficial comprovado via CLI agy; cada execução continua sob revisão do Codex.'
  },
  {
    id: 'glm',
    label: 'GLM',
    roles: ['worker'],
    capabilities: ['coding', 'long_context', 'background'],
    costClass: 'free_tier',
    trust: 'experimental',
    priority: 50,
    enabled: false,
    note: 'GLM-4.7-Flash é o candidato gratuito; ativação exige chave protegida e consentimento explícito.'
  },
  {
    id: 'hermes',
    label: 'Hermes',
    roles: ['worker'],
    capabilities: ['long_context', 'background'],
    costClass: 'local',
    trust: 'experimental',
    priority: 40,
    enabled: false,
    note: 'CLI/ACP oficial é candidato local; adapter e limites ainda não foram comprovados.'
  }
];
