import { build } from 'esbuild';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const nombre = process.argv.includes('--medir') ? 'infraestructura' : 'red';
const salida = resolve('obj', nombre + '.mjs');
const { metafile } = await build({
  entryPoints: ['tests/' + nombre + '.js'],
  outfile: salida,
  platform: 'node',
  format: 'esm',
  bundle: true,
  metafile: true,
});
for (const ruta of Object.keys(metafile.inputs)) {
  if (
    ruta.startsWith('src/') &&
    !/^src\/(juego|motor|mundo|funcionalidades|modalidades|red|base\/(estado|parametros)\.js)/.test(
      ruta,
    )
  )
    throw Error('El ensayo de red depende del navegador en ' + ruta);
}
await import(pathToFileURL(salida));
