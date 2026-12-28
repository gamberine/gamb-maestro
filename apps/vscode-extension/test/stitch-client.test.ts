import {describe, it, expect, vi} from 'vitest';
import {discoverStitchTools, runStitchTool, parseStitchArgs, toolIsReadOnly, supportedStitchTools} from '../src/stitch-client.js';

function fake() {
 const c={listTools:vi.fn(async()=>({tools:[{name:'list_projects'},{name:'generate_screen_from_text'},{name:'delete_project'},{name:'foreign_tool'}]})),callTool:vi.fn(async()=>({ok:true})),close:vi.fn(async()=>{})};
 return {c,factory:vi.fn(()=>c)};
}
describe('Stitch connector boundaries',()=>{
 it('discovers supported tools using the explicit credential and closes the session',async()=>{const {c,factory}=fake();expect((await discoverStitchTools('fake-secret',factory)).map(t=>t.name)).toEqual(['list_projects','generate_screen_from_text']);expect(factory).toHaveBeenCalledWith('fake-secret');expect(c.callTool).not.toHaveBeenCalled();expect(c.close).toHaveBeenCalledOnce();});
 it('does not execute unknown, destructive or nonconfirmed tools',async()=>{const {c,factory}=fake();await expect(runStitchTool('fake','delete_project',{},true,factory)).rejects.toThrow('não autorizada');await expect(runStitchTool('fake','generate_screen_from_text',{},false,factory)).rejects.toThrow('não autorizada');expect(c.callTool).not.toHaveBeenCalled();expect(factory).not.toHaveBeenCalled();});
 it('requires the selected tool still exists in the server list',async()=>{const {c,factory}=fake();await expect(runStitchTool('fake','file_get',{},true,factory)).rejects.toThrow('indisponível');expect(c.callTool).not.toHaveBeenCalled();expect(c.close).toHaveBeenCalledOnce();});
 it('calls the confirmed tool once and closes even after a failure',async()=>{const {c,factory}=fake();const args={prompt:'Synthetic screen'};expect(await runStitchTool('fake','generate_screen_from_text',args,true,factory)).toEqual({ok:true});expect(c.callTool).toHaveBeenCalledExactlyOnceWith('generate_screen_from_text',args);c.callTool.mockRejectedValueOnce(new Error('synthetic'));await expect(runStitchTool('fake','list_projects',{},true,factory)).rejects.toThrow('synthetic');expect(c.close).toHaveBeenCalledTimes(2);});
 it('validates JSON objects and ignores invalid tool data',()=>{expect(parseStitchArgs('{"a":1}')).toEqual({a:1});expect(()=>parseStitchArgs('[]')).toThrow();expect(()=>parseStitchArgs('null')).toThrow();expect(supportedStitchTools([null,{},'tool',{name:3}])).toEqual([]);expect(toolIsReadOnly('get_screen')).toBe(true);expect(toolIsReadOnly('conversation_send_message')).toBe(false);});
});
