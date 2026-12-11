import {describe, expect, it, vi} from 'vitest';
import {HttpsDispatchTransport} from '../src/remote/https-dispatch-transport.js';

const token = 'test-token-not-a-real-secret-0000';

describe('dispatch HTTPS boundary', () => {
  it('contacts only the configured broker and sends minimal receipt metadata', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('[]'))
      .mockResolvedValueOnce(new Response(null,{status:204}));
    const client = new HttpsDispatchTransport('https://broker.example.test',token,fetcher);
    await expect(client.pull('dell')).resolves.toEqual([]);
    await expect(client.acknowledge('dell',{id:'job-1',status:'completed'})).resolves.toBeUndefined();
    expect(fetcher).toHaveBeenCalledWith('https://broker.example.test/dispatch/pull',expect.objectContaining({redirect:'error',body:'{"deviceId":"dell"}'}));
    expect(fetcher).toHaveBeenCalledWith('https://broker.example.test/dispatch/ack',expect.objectContaining({redirect:'error',body:'{"deviceId":"dell","id":"job-1","status":"completed"}'}));
  });

  it('rejects insecure origin, oversized body and unconfirmed receipt', async () => {
    expect(()=>new HttpsDispatchTransport('http://broker.example.test',token)).toThrow('dispatch_transport_invalid');
    expect(()=>new HttpsDispatchTransport('https://broker.example.test/x',token)).toThrow('dispatch_transport_invalid');
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('x'.repeat(65_537)))
      .mockResolvedValueOnce(new Response('{}',{status:200}));
    const client = new HttpsDispatchTransport('https://broker.example.test',token,fetcher);
    await expect(client.pull('dell')).rejects.toThrow('dispatch_response_too_large');
    await expect(client.acknowledge('dell',{id:'job-1',status:'completed'})).rejects.toThrow('dispatch_ack_not_confirmed');
  });
});
