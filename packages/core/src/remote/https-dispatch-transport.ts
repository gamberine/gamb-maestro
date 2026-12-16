import type {DispatchReceipt, DispatchTransport} from './dispatch-worker.js';

const maxResponseBytes = 64 * 1024;

async function boundedJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('dispatch_response_empty');
  const pieces: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > maxResponseBytes) throw new Error('dispatch_response_too_large');
      pieces.push(next.value);
    }
  } finally {await reader.cancel();}
  return JSON.parse(Buffer.concat(pieces).toString('utf8')) as unknown;
}

/** Explicitly provisioned broker only. Requests never follow redirects or listen locally. */
export class HttpsDispatchTransport implements DispatchTransport {
  private readonly origin: string;
  constructor(
    broker: string,
    private readonly deviceToken: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {
    const url = new URL(broker);
    if (url.protocol !== 'https:' || url.username || url.password || url.href !== url.origin + '/' ||
        !/^[a-zA-Z0-9._~-]{24,512}$/.test(deviceToken)) throw new Error('dispatch_transport_invalid');
    this.origin = url.origin;
  }

  private async request(route: '/dispatch/pull' | '/dispatch/ack', payload: object): Promise<Response> {
    const response = await this.fetcher(this.origin + route, {
      method: 'POST',
      headers: {authorization: 'Bearer ' + this.deviceToken, 'content-type': 'application/json', accept: 'application/json'},
      body: JSON.stringify(payload), redirect: 'error', signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error('dispatch_http_' + response.status);
    }
    return response;
  }

  async pull(deviceId: string): Promise<readonly unknown[]> {
    const result = await boundedJson(await this.request('/dispatch/pull',{deviceId}));
    if (!Array.isArray(result)) throw new Error('dispatch_response_invalid');
    return result as unknown[];
  }

  async acknowledge(deviceId: string, receipt: DispatchReceipt): Promise<void> {
    const response = await this.request('/dispatch/ack',{deviceId,id:receipt.id,status:receipt.status});
    await response.body?.cancel();
    if (response.status !== 204) throw new Error('dispatch_ack_not_confirmed');
  }
}
