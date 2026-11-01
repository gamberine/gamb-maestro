import {beforeEach, describe, expect, it, vi} from 'vitest';
const host = vi.hoisted(() => ({commands: new Map<string, (...args: any[]) => any>(), documents: [] as any[], active: undefined as any, messages: [] as string[]}));
vi.mock('vscode', () => ({
  commands: {registerCommand: (name: string, callback: (...args: any[]) => any) => { host.commands.set(name, callback); return {dispose() {}}; }},
  workspace: {get textDocuments() { return host.documents; }},
  window: {get activeTextEditor() { return host.active; }, showInformationMessage: async (text: string) => {host.messages.push(text);}},
  Uri: {parse: (text: string) => ({toString: () => text})},
}));
import {registerEditorInspection} from '../src/editor-inspection.js';

describe('editor inspection', () => {
  beforeEach(() => {host.commands.clear(); host.documents = []; host.messages = []; host.active = undefined; registerEditorInspection({subscriptions: []} as any);});
  it('blocks dirty documents and returns the exact observed version without saving', async () => {
    const save = vi.fn();
    const document = {uri: {toString: () => 'file:///exact.css'}, version: 17, isDirty: true, save};
    host.documents = [document];
    const result = await host.commands.get('gambMaestro.inspectEditor')!('file:///exact.css');
    expect(result).toMatchObject({uri: 'file:///exact.css', version: 17, isDirty: true, state: 'blocked'});
    expect(save).not.toHaveBeenCalled();
    expect(document.isDirty).toBe(true);
  });
  it('does not report an unopened document as clean', async () => {
    expect(await host.commands.get('gambMaestro.inspectEditor')!('file:///unknown.css')).toMatchObject({state: 'unknown'});
  });
  it('reports clean active documents as observation, never as permission to write', async () => {
    const document = {uri: {toString: () => 'file:///clean.ts'}, version: 2, isDirty: false};
    host.documents = [document]; host.active = {document};
    expect(await host.commands.get('gambMaestro.inspectEditor')!()).toMatchObject({version: 2, isDirty: false, state: 'observed'});
    expect(host.messages).toHaveLength(1);
  });
});
