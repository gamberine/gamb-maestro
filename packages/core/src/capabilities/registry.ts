import type {ProviderRisk} from '../providers/catalog.js';

export type CapabilityKind = 'provider' | 'connector' | 'tool';

export interface CapabilityManifest {
  id: string;
  name: string;
  type: CapabilityKind;
  version: string;
  status: 'active' | 'disabled' | 'experimental';
  source: {origin: 'local' | 'official_mcp' | 'official_sdk' | 'external'; ref: string};
  capabilities: string[];
  dependencies: string[];
  compatibleStacks: string[];
  permissions: string[];
  risk: ProviderRisk;
  rollback: string;
}

export const CAPABILITY_REGISTRY: readonly CapabilityManifest[] = [
  {id: 'figma', name: 'Figma MCP', type: 'connector', version: '1.0.0', status: 'disabled', source: {origin: 'official_mcp', ref: 'https://mcp.figma.com/mcp'}, capabilities: ['design-read', 'design-write', 'design-to-code', 'code-connect'], dependencies: ['MCP client autorizado'], compatibleStacks: ['web', 'mobile', 'desktop'], permissions: ['oauth', 'external-write-confirmation'], risk: 'high', rollback: 'Desabilitar connector e revogar OAuth.'},
  {id: 'stitch', name: 'Google Stitch', type: 'connector', version: '1.0.0', status: 'disabled', source: {origin: 'official_mcp', ref: 'https://stitch.googleapis.com/mcp'}, capabilities: ['design-ideation', 'ui-generation', 'export'], dependencies: ['MCP HTTP oficial e chave API Google'], compatibleStacks: ['web', 'mobile'], permissions: ['external-read', 'external-write-confirmation'], risk: 'high', rollback: 'Desabilitar connector e remover configuração local.'},
  {id: 'lovable', name: 'Lovable', type: 'connector', version: '1.0.0', status: 'experimental', source: {origin: 'external', ref: 'https://docs.lovable.dev/'}, capabilities: ['prototype-import'], dependencies: ['Conta e projeto Lovable'], compatibleStacks: ['web'], permissions: ['external-read'], risk: 'medium', rollback: 'Desabilitar connector.'},
  {id: 'remote-ssh', name: 'Remote SSH', type: 'tool', version: '1.0.0', status: 'disabled', source: {origin: 'local', ref: 'OpenSSH'}, capabilities: ['remote-edit'], dependencies: ['OpenSSH', 'VS Code Remote SSH'], compatibleStacks: ['server'], permissions: ['network', 'remote-files'], risk: 'critical', rollback: 'Desabilitar perfil e manter arquivos remotos inalterados.'},
  {id: 'sftp', name: 'SFTP controlado', type: 'tool', version: '1.0.0', status: 'disabled', source: {origin: 'local', ref: 'OpenSSH sftp'}, capabilities: ['remote-list', 'remote-download', 'remote-upload'], dependencies: ['OpenSSH'], compatibleStacks: ['server'], permissions: ['network', 'remote-files', 'overwrite-confirmation'], risk: 'critical', rollback: 'Restaurar backup remoto e desabilitar perfil.'},
];
