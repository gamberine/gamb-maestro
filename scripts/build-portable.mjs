import {bundleSkills} from './bundle-skills.mjs';
import path from 'node:path';
const output = path.resolve('outputs');
await bundleSkills(process.cwd(),path.join(output,'portable'),output);
