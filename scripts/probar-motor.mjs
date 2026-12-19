import { build } from 'esbuild';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const salida = resolve('obj/partida.mjs');
const resultado = await build({
  entryPoints: ['tests/partida.js'],
  outfile: salida,
  platform: 'node',
  format: 'esm',
  bundle: true,
  metafile: true,
});
for (const ruta of Object.keys(resultado.metafile.inputs)) {
  if (
    ruta.startsWith('src/') &&
    !/^src\/(juego|motor|mundo|funcionalidades|modalidades|base\/(estado|parametros)\.js)/.test(
      ruta,
    )
  )
    throw Error('Dependencia del motor inesperada: ' + ruta);
}
await import(pathToFileURL(salida));
