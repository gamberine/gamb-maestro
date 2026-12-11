import {mkdir, open, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {writeJsonAtomic} from '../state/atomic-json-file.js';

export interface DispatchTicket {
  id: string;
  deviceId: string;
  workspaceId: string;
  kind: 'connectivity-check';
  notBefore: number;
  expiresAt: number;
}

export type DispatchOutcome = 'completed' | 'expired' | 'workspace-not-authorized' | 'interrupted';
export interface DispatchReceipt {id: string; status: DispatchOutcome}

/** Transport must authenticate the device and keep a ticket until its receipt is confirmed. */
export interface DispatchTransport {
  pull(deviceId: string): Promise<readonly unknown[]>;
  acknowledge(deviceId: string, receipt: DispatchReceipt): Promise<void>;
}

const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
const keys = ['deviceId', 'expiresAt', 'id', 'kind', 'notBefore', 'workspaceId'];

export function parseDispatchTicket(input: unknown): DispatchTicket {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).sort().join(',') !== keys.join(',')) throw new Error('dispatch_schema_invalid');
  const t = input as Partial<DispatchTicket>;
  if (typeof t.id !== 'string' || !idPattern.test(t.id) ||
      typeof t.deviceId !== 'string' || !idPattern.test(t.deviceId) ||
      typeof t.workspaceId !== 'string' || !idPattern.test(t.workspaceId) ||
      t.kind !== 'connectivity-check' || !Number.isSafeInteger(t.notBefore) ||
      !Number.isSafeInteger(t.expiresAt) || t.notBefore! < 0 || t.expiresAt! <= t.notBefore!) {
    throw new Error('dispatch_schema_invalid');
  }
  return t as DispatchTicket;
}

function sameTicket(a: DispatchTicket, b: DispatchTicket): boolean {
  return a.id === b.id && a.deviceId === b.deviceId && a.workspaceId === b.workspaceId &&
    a.kind === b.kind && a.notBefore === b.notBefore && a.expiresAt === b.expiresAt;
}

type LedgerRecord = {ticket: DispatchTicket; status: DispatchOutcome | 'accepted'};

function parseRecord(serialized: string): LedgerRecord {
  const r = JSON.parse(serialized) as Partial<LedgerRecord>;
  if (!r || (r.status !== 'accepted' && r.status !== 'completed' && r.status !== 'expired' &&
      r.status !== 'interrupted' && r.status !== 'workspace-not-authorized')) throw new Error('dispatch_ledger_invalid');
  return {ticket: parseDispatchTicket(r.ticket), status: r.status};
}

/**
 * One active runner per locally registered device. Redeliveries only resend the saved receipt.
 * A stale accepted marker fails closed: it never causes a second execution after a crash.
 * The pilot accepts only the built-in connectivity check; its envelope cannot carry commands,
 * prompts, credentials, paths or URLs. The caller supplies trusted local workspace IDs.
 */
export class DispatchWorker {
  private inFlight?: Promise<number>;

  constructor(
    private readonly stateDirectory: string,
    private readonly deviceId: string,
    private readonly workspaces: ReadonlySet<string>,
    private readonly transport: DispatchTransport,
    private readonly now: () => number = Date.now,
  ) {
    if (!idPattern.test(deviceId)) throw new Error('dispatch_device_invalid');
  }

  poll(): Promise<number> {
    if (!this.inFlight) this.inFlight = this.pollOnce().finally(() => {this.inFlight = undefined;});
    return this.inFlight;
  }

  private async pollOnce(): Promise<number> {
    const tickets = await this.transport.pull(this.deviceId);
    if (!Array.isArray(tickets) || tickets.length > 50) throw new Error('dispatch_batch_invalid');
    let count = 0;
    for (const input of tickets) {
      const ticket = parseDispatchTicket(input);
      if (ticket.deviceId !== this.deviceId) throw new Error('dispatch_device_mismatch');
      if (this.now() < ticket.notBefore) continue;
      const receipt = await this.accept(ticket);
      await this.transport.acknowledge(this.deviceId, receipt);
      count++;
    }
    return count;
  }

  private async accept(ticket: DispatchTicket): Promise<DispatchReceipt> {
    const directory = join(this.stateDirectory, this.deviceId);
    await mkdir(directory, {recursive: true, mode: 0o700});
    const file = join(directory, ticket.id + '.json');
    let marker;
    try {marker = await open(file, 'wx', 0o600);}
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      const saved = parseRecord(await readFile(file, 'utf8'));
      if (!sameTicket(ticket, saved.ticket)) throw new Error('dispatch_id_conflict');
      if (saved.status !== 'accepted') return {id: ticket.id, status: saved.status};
      // Never infer completion if a prior process stopped between journal writes.
      return {id: ticket.id, status: 'interrupted'};
    }
    try {
      await marker.writeFile(JSON.stringify({ticket, status: 'accepted'}), 'utf8');
      await marker.sync();
    } finally {await marker.close();}
    const status = !this.workspaces.has(ticket.workspaceId) ? 'workspace-not-authorized'
      : this.now() >= ticket.expiresAt ? 'expired' : 'completed';
    await writeJsonAtomic(file, {ticket, status});
    return {id: ticket.id, status};
  }
}

/** Cheap bounded retries; call poll directly on a trusted reconnection notification. */
export function dispatchRetryDelayMs(consecutiveFailures: number): number {
  if (!Number.isSafeInteger(consecutiveFailures) || consecutiveFailures < 0) throw new Error('dispatch_retry_invalid');
  return Math.min(15 * 60_000, 60_000 * 2 ** Math.min(consecutiveFailures, 4));
}
