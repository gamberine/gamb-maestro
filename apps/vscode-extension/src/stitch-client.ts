import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {ListToolsResultSchema,CallToolResultSchema} from '@modelcontextprotocol/sdk/types.js';

export const STITCH_ENDPOINT = 'https://stitch.googleapis.com/mcp';
export interface StitchTool {name: string; description?: string; inputSchema?: unknown}
export interface StitchClient {listTools(): Promise<{tools: unknown[]}>; callTool(name: string, args: Record<string, unknown>): Promise<unknown>; close(): Promise<void>}
export type ClientFactory = (key: string) => StitchClient;
const READ_ONLY = new Set(['list_projects','list_screens','get_project','get_screen','project_list','canvas_list','file_get']);
const SUPPORTED = new Set([...READ_ONLY,'create_project','generate_screen_from_text','edit_screens','generate_variants','project_create','conversation_send_message']);
export function toolIsReadOnly(name: string): boolean {return READ_ONLY.has(name);}
export function supportedStitchTools(items: readonly unknown[]): StitchTool[] {
  return items.filter((item): item is StitchTool => typeof item === 'object' && item !== null && 'name' in item && typeof item.name === 'string' && SUPPORTED.has(item.name));
}
export function parseStitchArgs(value: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Informe um objeto JSON.');
  return parsed as Record<string, unknown>;
}
// Use official Streamable HTTP MCP transport without importing the Stitch HTML parser.
export const defaultStitchClient: ClientFactory = key => {
  const client=new Client({name:'gamb-maestro-stitch',version:'1.2.3'},{capabilities:{}});
  const transport=new StreamableHTTPClientTransport(new URL(STITCH_ENDPOINT),{requestInit:{headers:{'X-Goog-Api-Key':key},redirect:'error'}});
  let connected=false;
  const connect=async()=>{if(!connected){await client.connect(transport);connected=true;}};
  return {
    async listTools(){await connect();return client.request({method:'tools/list',params:{}},ListToolsResultSchema);},
    async callTool(name,args){await connect();const result=await client.request({method:'tools/call',params:{name,arguments:args}},CallToolResultSchema,{timeout:300_000});if(result.isError)throw new Error('Google Stitch recusou a operação.');return result;},
    async close(){await client.close();},
  };
};
export async function discoverStitchTools(key: string, factory: ClientFactory = defaultStitchClient): Promise<StitchTool[]> {
  const client = factory(key);
  try {return supportedStitchTools((await client.listTools()).tools);} finally {await client.close().catch(() => {});}
}
export async function runStitchTool(key: string, name: string, args: Record<string, unknown>, confirmed: boolean, factory: ClientFactory = defaultStitchClient): Promise<unknown> {
  if (!SUPPORTED.has(name) || !confirmed) throw new Error('Operação não autorizada.');
  const client = factory(key);
  try {if (!supportedStitchTools((await client.listTools()).tools).some(tool => tool.name === name)) throw new Error('Ferramenta indisponível.'); return await client.callTool(name,args);} finally {await client.close().catch(() => {});}
}
