/**
 * Local: una página autónoma para abrir con file://.
 * Producción: recursos con hash para la caché, referencias relativas y sin mapas de fuentes.
 * Ambos destinos compilan la misma entrada. El HTML local no interviene en el despliegue.
 */
import { ajustes, niveles, validarConfiguracion, completarAyuda } from './configuracion.mts';
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

validarConfiguracion(ajustes, niveles);
const web = process.argv.includes('--web');
const destino = web ? 'publicacion/web' : '.';
const cargar = web ? 'file' : 'dataurl';
const resultado = await build({
  entryPoints: { juego: 'src/principal.ts', estilos: 'src/estilos/juego.css' },
  outdir: 'assets',
  publicPath: web ? './assets' : '',
  bundle: true,
  write: false,
  minify: web,
  target: ['es2022', 'safari16'],
  legalComments: 'none',
  loader: { '.png': cargar, '.wav': cargar, '.mp3': cargar },
  entryNames: '[name]-[hash]',
  assetNames: '[name]-[hash]',
  format: 'iife',
});

let pagina = completarAyuda(await readFile('plantilla.html', 'utf8'), ajustes, niveles);
if (web) {
  // Evita desplegar referencias que se resuelvan desde la raíz en lugar de assets/.
  const codigo = resultado.outputFiles.find((archivo) => archivo.path.endsWith('.js'))?.text;
  if (!codigo) throw Error('Falta el código de la aplicación');
  for (const archivo of resultado.outputFiles) {
    if (
      /\.(png|wav|mp3)$/.test(archivo.path) &&
      !codigo.includes('./assets/' + basename(archivo.path))
    ) {
      throw Error('Ruta incorrecta para ' + basename(archivo.path));
    }
  }
  await mkdir(join(destino, 'assets'), { recursive: true });
  for (const nombre of ['manifest.webmanifest', 'pedottes.png'])
    await copyFile(nombre, join(destino, nombre));
  await publicarMiniPeddo(join(destino, 'miniPeddo'));
  // El texto dentro de los elementos conserva sus espacios.
  pagina = pagina.replace(/^\s+/gm, '').replace(/>\n</g, '><');
}
let bytes = 0;
for (const archivo of resultado.outputFiles) {
  const nombre = basename(archivo.path);
  const ruta = 'assets/' + nombre;
  if (web) await writeFile(join(destino, ruta), archivo.contents);
  if (nombre.endsWith('.js')) {
    pagina = pagina.replace('<!-- JUEGO -->', () =>
      web ? '<script src="' + ruta + '"></script>' : '<script>\n' + archivo.text + '</script>',
    );
  } else if (nombre.endsWith('.css')) {
    pagina = pagina.replace('<!-- ESTILOS -->', () =>
      web ? '<link rel="stylesheet" href="' + ruta + '">' : '<style>\n' + archivo.text + '</style>',
    );
  }
  bytes += archivo.contents.length;
}
if (!pagina.includes('<script') || !pagina.includes(web ? 'rel="stylesheet"' : '<style>'))
  throw Error('Faltan las entradas de la plantilla');
await writeFile(join(destino, 'index.html'), pagina);
console.log('HTML, bytes:', Buffer.byteLength(pagina), 'Recursos compilados:', bytes);

/** Solo la demo y su guía. El servidor local y las pruebas quedan fuera del sitio. */
async function publicarMiniPeddo(carpeta: string) {
  for (const dir of ['docs', 'src', 'vendor']) {
    await mkdir(join(carpeta, dir), { recursive: true });
  }
  for (const archivo of [
    'estilo.css',
    'patio.svg',
    'docs/guia.css',
    'docs/conexiones.svg',
    'docs/recorrido.svg',
    'vendor/peerjs.min.js',
    'vendor/LICENSE.txt',
    'src/ajustes.mjs',
    'src/app.mjs',
    'src/canal.mjs',
    'src/dibujo.mjs',
    'src/fotos.mjs',
    'src/motor.mjs',
    'src/replica.mjs',
    'src/sala.mjs',
  ]) {
    await copyFile(join('miniPeddo', archivo), join(carpeta, archivo));
  }
  // También funcionan las URL sin barra final. La copia local conserva rutas relativas.
  for (const dir of ['', 'docs/']) {
    const html = await readFile(join('miniPeddo', dir, 'index.html'), 'utf8');
    const base = '<base href="/miniPeddo/' + dir + '" />';
    await writeFile(join(carpeta, dir, 'index.html'), html.replace('<head>', '<head>' + base));
  }
}
