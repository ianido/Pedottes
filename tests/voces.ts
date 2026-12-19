/** Prueba el mismo recurso que se incrusta en el archivo HTML autónomo. */
import assert from 'node:assert/strict';

import { setImmediate as esperar } from 'node:timers/promises';

import { precargarVoces, reaccion, cancelarVoz } from '../src/audio/voces.ts';
import { sonidoLocal, partida } from '../src/interfaz/sesion.ts';
import segmentos from '../audio/voces.json';
import { eventos } from '../src/juego/actividad.ts';

const marcas: Record<string, number[]> = segmentos;
let descargas = 0;
let ultima: { detenida: boolean; onended: () => void };
const inicios: [number, number][] = [];
const salida = {
  connect() {
    return this;
  },
};
const contexto = {
  decodeAudioData(datos: ArrayBuffer) {
    descargas++;
    return Buffer.from(datos);
  },
  createGain() {
    return { ...salida, gain: {} };
  },
  createBufferSource() {
    const fuente = {
      detenida: false,
      onended() {},
      ...salida,
      start(_cuando: number, inicio: number, duracion: number) {
        inicios.push([inicio, duracion]);
      },
      stop() {
        this.detenida = true;
      },
    };
    ultima = fuente;
    return fuente;
  },
};
Object.assign(sonidoLocal, { bus: salida, contexto });
const wav: unknown = await precargarVoces();
assert(Buffer.isBuffer(wav));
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
  ultima!.onended();
}
assert.equal(descargas, 1);
partida.tiempo += 3;
reaccion({ tipo: 0 }, 1);
await esperar();
cancelarVoz();
assert(ultima!.detenida);
const cuenta = inicios.length;
partida.tiempo += 3;
reaccion({ tipo: 0 }, 1);
cancelarVoz();
await esperar();
sonidoLocal.mudo = true;
partida.tiempo += 3;
reaccion({ tipo: 0 }, 0);
await esperar();
assert.equal(inicios.length, cuenta);
console.log(
  'OK doce segmentos WAV, reacciones y avisos sin sintetizador, una decodificación, cancelación y silencio',
);
