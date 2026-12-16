// Explicit maintenance job. It only reports candidates and never modifies a skill.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const index = JSON.parse(await readFile('domains/editorial/sources.json','utf8'));
const results = [];
for (const entry of index.watch) {
  try {
    const response = await fetch(entry.url,{headers:{'User-Agent':'Gamb-Maestro-Editorial'},signal:AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const body = await response.text();
    const value = entry.field ? JSON.parse(body)[entry.field] : createHash('sha256').update(body).digest('hex');
    results.push({url:entry.url,observed:value,reviewed:entry.reviewed,status:value === entry.reviewed ? 'current' : 'review'});
  } catch (error) { results.push({url:entry.url,status:'unavailable',reason:String(error)}); }
}
console.log(JSON.stringify({checkedAt:new Date().toISOString(),results},null,2));
if (results.some(item => item.status === 'unavailable')) process.exitCode = 1;
