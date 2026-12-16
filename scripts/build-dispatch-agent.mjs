import esbuild from 'esbuild';
await esbuild.build({entryPoints:['packages/core/src/remote/dispatch-agent.ts'],bundle:true,platform:'node',target:'node22',format:'cjs',outfile:'outputs/maestro-dispatch-agent.cjs'});
