import {mkdtemp, mkdir, readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import {DispatchWorker, dispatchRetryDelayMs, parseDispatchTicket, type DispatchTransport} from '../src/remote/dispatch-worker.js';

const ticket = {id: 'job-1', deviceId: 'dell', workspaceId: 'site', kind: 'connectivity-check', notBefore: 10, expiresAt: 100} as const;
const directory = () => mkdtemp(join(tmpdir(), 'maestro-dispatch-test-'));

describe('dispatch worker', () => {
  it('waits offline, saves the receipt before ack, and resends after restart', async () => {
    const dir = await directory();
    const ack = vi.fn<DispatchTransport['acknowledge']>().mockRejectedValueOnce(Error('network'));
    const pull = vi.fn<DispatchTransport['pull']>().mockRejectedValueOnce(Error('offline')).mockResolvedValue([ticket]);
    const transport = {pull, acknowledge: ack};
    const worker = new DispatchWorker(dir, 'dell', new Set(['site']), transport, () => 11);
    await expect(worker.poll()).rejects.toThrow('offline');
    await expect(worker.poll()).rejects.toThrow('network');
    const file = join(dir, 'dell', 'job-1.json');
    const previous = await readFile(file, 'utf8');
    expect(JSON.parse(previous).status).toBe('completed');
    const reopened = new DispatchWorker(dir, 'dell', new Set(['site']), transport, () => 101);
    await expect(reopened.poll()).resolves.toBe(1);
    expect(ack).toHaveBeenLastCalledWith('dell', {id:'job-1',status:'completed'});
    expect(await readFile(file, 'utf8')).toBe(previous);
  });

  it('does not run before schedule, after expiry, on another device or for an unapproved workspace', async () => {
    let time = 9;
    const ack = vi.fn<DispatchTransport['acknowledge']>().mockResolvedValue();
    const pull = vi.fn<DispatchTransport['pull']>().mockResolvedValue([ticket]);
    const transport = {pull, acknowledge: ack};
    const dir = await directory();
    await expect(new DispatchWorker(dir,'dell',new Set(['site']),transport,()=>time).poll()).resolves.toBe(0);
    time = 100;
    await expect(new DispatchWorker(dir,'dell',new Set(['site']),transport,()=>time).poll()).resolves.toBe(1);
    expect(ack).toHaveBeenLastCalledWith('dell',{id:'job-1',status:'expired'});
    await expect(new DispatchWorker(dir,'other',new Set(['site']),transport,()=>11).poll()).rejects.toThrow('dispatch_device_mismatch');
    await expect(new DispatchWorker(await directory(),'dell',new Set(),transport,()=>11).poll()).resolves.toBe(1);
    expect(ack).toHaveBeenLastCalledWith('dell',{id:'job-1',status:'workspace-not-authorized'});
  });

  it('surfaces interrupted work without re-executing or reporting completion', async () => {
    const dir = await directory();
    await mkdir(join(dir,'dell'));
    await writeFile(join(dir,'dell','job-1.json'),JSON.stringify({ticket,status:'accepted'}));
    const acknowledge = vi.fn<DispatchTransport['acknowledge']>().mockResolvedValue();
    const t = {pull: async () => [ticket], acknowledge};
    await new DispatchWorker(dir,'dell',new Set(['site']),t,()=>11).poll();
    expect(acknowledge).toHaveBeenCalledWith('dell',{id:'job-1',status:'interrupted'});
    const altered = {pull: async () => [{...ticket,expiresAt:200}], acknowledge};
    await expect(new DispatchWorker(dir,'dell',new Set(['site']),altered,()=>11).poll()).rejects.toThrow('dispatch_id_conflict');
  });

  it('rejects extra payload, paths and arbitrary operations and bounds retry intervals', () => {
    expect(()=>parseDispatchTicket({...ticket, command:'arbitrary'})).toThrow();
    expect(()=>parseDispatchTicket({...ticket, id:'../file'})).toThrow();
    expect(()=>parseDispatchTicket({...ticket, kind:'shell'})).toThrow();
    expect(dispatchRetryDelayMs(0)).toBe(60_000);
    expect(dispatchRetryDelayMs(100)).toBe(900_000);
  });
});
