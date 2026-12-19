import { build } from 'esbuild';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const salida = resolve('obj/laboratorio');
await mkdir(salida, { recursive: true });
if (process.argv[2]) {
  const archivo = resolve(salida, 'prueba.mjs');
  await build({
    entryPoints: ['tests/laboratorio.ts'],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: archivo,
  });
  if (process.argv[2] === '--probar') process.argv.splice(2, 1);
  await import(pathToFileURL(archivo).href);
} else {
  const resultado = await build({
    entryPoints: ['herramientas/principal.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2022',
  });
  const html = await readFile('herramientas/laboratorio.html', 'utf8');
  const css = await readFile('herramientas/laboratorio.css', 'utf8');
  const archivo = resolve(salida, 'index.html');
  await writeFile(
    archivo,
    html
      .replace('/*estilos*/', () => css)
      .replace('/*aplicacion*/', () => resultado.outputFiles[0].text),
  );
  console.log(pathToFileURL(archivo).href);
}
