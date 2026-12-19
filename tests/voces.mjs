/** Prueba el mismo recurso que se incrusta en el archivo HTML autónomo. */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { setImmediate as esperar } from 'node:timers/promises';

globalThis.Image = class {};
globalThis.window = { navigator: { maxTouchPoints: 5 } };
globalThis.document = { querySelector: () => ({ getContext: () => ({}) }) };

await build({
  stdin: {
    contents: [
      "export * from './src/audio/voces.ts';",
      "export {sonidoLocal, partida} from './src/interfaz/sesion.ts';",
      "export {default as marcas} from './audio/voces.json';",
      "export {eventos} from './src/juego/actividad.ts';",
    ].join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'obj/voces.mjs',
  loader: { '.wav': 'dataurl', '.png': 'dataurl' },
});
const { precargarVoces, reaccion, cancelarVoz, sonidoLocal, partida, marcas, eventos } =
  await import('../obj/voces.mjs');
let descargas = 0;
let ultima;
const inicios = [];
const salida = {
  connect() {
    return this;
  },
};
sonidoLocal.bus = salida;
sonidoLocal.contexto = {
  decodeAudioData(datos) {
    descargas++;
    return Buffer.from(datos);
  },
  createGain() {
    return { ...salida, gain: {} };
  },
  createBufferSource() {
    ultima = {
      ...salida,
      start(_cuando, inicio, duracion) {
        inicios.push([inicio, duracion]);
      },
      stop() {
        this.detenida = true;
      },
    };
    return ultima;
  },
};
const wav = await precargarVoces();
assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
assert.equal(wav.readUInt16LE(22), 1);
assert.equal(wav.readUInt16LE(34), 16);
const frecuencia = wav.readUInt32LE(24);
let fin = 0;
assert.equal(Object.keys(marcas).length, 12);
for (const [texto, [inicio, duracion]] of Object.entries(marcas)) {
  assert(inicio >= fin && duracion > 0.3);
  fin = inicio + duracion;
  let maximo = 0;
  for (let i = Math.ceil(inicio * frecuencia); i < Math.floor(fin * frecuencia); i++)
    maximo = Math.max(maximo, Math.abs(wav.readInt16LE(44 + 2 * i)));
  assert(maximo > 1000, 'Clip vacío ' + texto);
}
for (const texto of [
  '¡Uy, qué peste!',
  '¡Ay, no!',
  '¡Me vengaré!',
  ...eventos,
  '¡La abuela se quitó la chancleta!',
]) {
  partida.tiempo += 3;
  const indice = ['¡Uy, qué peste!', '¡Ay, no!', '¡Me vengaré!'].indexOf(texto);
  reaccion({ tipo: 0 }, indice === -1 ? 1 : indice, indice === -1 ? texto : undefined);
  await esperar();
  assert.deepEqual(inicios.at(-1), marcas[texto]);
  ultima.onended();
}
assert.equal(descargas, 1);
partida.tiempo += 3;
reaccion({}, 1);
await esperar();
cancelarVoz();
assert(ultima.detenida);
const cuenta = inicios.length;
partida.tiempo += 3;
reaccion({}, 1);
cancelarVoz();
await esperar();
sonidoLocal.mudo = true;
partida.tiempo += 3;
reaccion({}, 0);
await esperar();
assert.equal(inicios.length, cuenta);
console.log(
  'OK doce segmentos WAV, reacciones y avisos sin sintetizador, una decodificación, cancelación y silencio',
);
