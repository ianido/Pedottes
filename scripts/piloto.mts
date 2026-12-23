import { build } from 'esbuild';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const prueba = process.argv.includes('--probar');
const medir = process.argv.includes('--medir');
const salida = resolve(
  'obj',
  medir ? 'medir-cadencia.mjs' : prueba ? 'prueba-piloto.mjs' : 'piloto.mjs',
);
await build({
  entryPoints: [medir ? 'tests/cadencia.ts' : prueba ? 'tests/piloto.ts' : 'scripts/arrancar.ts'],
  outfile: salida,
  platform: 'node',
  format: 'esm',
  bundle: true,
  external: ['ws', 'pg', 'jose', '@electric-sql/pglite'],
});
await import(pathToFileURL(salida).href);
