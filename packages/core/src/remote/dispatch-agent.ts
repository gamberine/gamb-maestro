import {setTimeout as delay} from 'node:timers/promises';
import {isAbsolute} from 'node:path';
import {DispatchWorker, dispatchRetryDelayMs} from './dispatch-worker.js';
import {HttpsDispatchTransport} from './https-dispatch-transport.js';

async function main(): Promise<void> {
  const [mode, ...rest] = process.argv.slice(2);
  if (rest.length || (mode !== '--once' && mode !== '--watch')) throw new Error('dispatch_mode_invalid');
  const {MAESTRO_DISPATCH_BROKER, MAESTRO_DISPATCH_TOKEN, MAESTRO_DEVICE_ID, MAESTRO_WORKSPACE_IDS, MAESTRO_DISPATCH_STATE} = process.env;
  if (!MAESTRO_DISPATCH_BROKER || !MAESTRO_DISPATCH_TOKEN || !MAESTRO_DEVICE_ID ||
      !MAESTRO_DISPATCH_STATE || !isAbsolute(MAESTRO_DISPATCH_STATE) || !MAESTRO_WORKSPACE_IDS) throw new Error('dispatch_config_missing');
  const workspaces = MAESTRO_WORKSPACE_IDS.split(',');
  if (workspaces.some(id=>! /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(id))) throw new Error('dispatch_workspaces_invalid');
  const transport = new HttpsDispatchTransport(MAESTRO_DISPATCH_BROKER,MAESTRO_DISPATCH_TOKEN);
  const worker = new DispatchWorker(MAESTRO_DISPATCH_STATE,MAESTRO_DEVICE_ID,new Set(workspaces),transport);
  if (mode === '--once') {
    const acknowledged = await worker.poll();
    console.log(JSON.stringify({acknowledged}));
    return;
  }
  const stop = new AbortController();
  process.once('SIGINT',()=>stop.abort());
  process.once('SIGTERM',()=>stop.abort());
  let failures = 0;
  while (!stop.signal.aborted) {
    try {
      await worker.poll();
      failures = 0;
    } catch {
      if (failures === 0) console.error('dispatch_temporarily_unavailable');
      failures = Math.min(failures + 1, 4);
    }
    await delay(dispatchRetryDelayMs(failures),undefined,{signal:stop.signal}).catch(error=>{
      if (!stop.signal.aborted) throw error;
    });
  }
}

main().catch(error=>{
  const reason = error instanceof Error && /^dispatch_[a-z0-9_]+$/.test(error.message) ? error.message : 'dispatch_failed';
  console.error(reason);
  process.exitCode = 1;
});
