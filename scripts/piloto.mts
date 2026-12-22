import { build } from 'esbuild';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const prueba = process.argv.includes('--probar');
const salida = resolve('obj', prueba ? 'prueba-piloto.mjs' : 'piloto.mjs');
await build({
  entryPoints: [prueba ? 'tests/piloto.ts' : 'scripts/arrancar.ts'],
  outfile: salida,
  platform: 'node',
  format: 'esm',
  bundle: true,
  external: ['ws'],
});
await import(pathToFileURL(salida).href);
