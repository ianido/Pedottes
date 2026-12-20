import { strict as assert } from 'node:assert';
import { sonidoPodio, detenerPodio } from '../src/audio/podio.ts';
import { sonidoLocal } from '../src/interfaz/sesion.ts';
import { vuelo } from '../src/interfaz/cohetes.ts';

const activos = new Set<number>();
const comienzos: number[] = [];
const ctx = {
  state: 'running',
  currentTime: 0,
  decodeAudioData: async (datos: ArrayBuffer) => ({ duration: 30, bytes: datos.byteLength }),
  createGain: () => ({ gain: {}, connect() {} }),
  createBufferSource() {
    return {
      buffer: { bytes: 0 },
      playbackRate: {},
      connect: (salida: unknown) => salida,
      start() {
        comienzos.push(this.buffer.bytes);
        activos.add(this.buffer.bytes);
      },
      stop() {
        activos.delete(this.buffer.bytes);
      },
    };
  },
};
Object.assign(sonidoLocal, { contexto: ctx, bus: {}, mudo: false, conMusica: true });
sonidoPodio('juego', 0, 0, false);
// Las pistas de prueba son exactamente los MP3 empotrados por esbuild.
await new Promise((resolve) => setImmediate(resolve));
const sala = (ms: number) => sonidoPodio('resumen', 100, 100 + ms, false);
sala(0);
sala(100);
assert.equal(comienzos.length, 2, 'Una melodía de sala y unos aplausos');
sonidoLocal.conMusica = false;
sala(300);
assert.deepEqual([...activos], [comienzos[1]]);
sonidoLocal.conMusica = true;
sonidoPodio('mini', 0, 500, false);
assert.equal(activos.size, 0);
sonidoPodio('victoria', 1000, 1000, false);
assert.equal(activos.size, 3);
assert.notEqual(comienzos[0], comienzos[2], 'La pieza final es diferente');
assert.equal(comienzos[1], comienzos[3], 'Ambos podios reciben aplausos');
assert(vuelo(0, 0).hastaEstallido > 0);
assert(vuelo(0.8, 0).hastaEstallido < 0);
for (let t = 0; t < 9000; t += 40) sonidoPodio('victoria', 1000, 1000 + t, false);
assert(comienzos.length > 5 && comienzos.length < 12, 'Los cohetes se espacian y continúan');
assert(
  comienzos.slice(5).every((x) => x === comienzos[4]),
  'Solo se repiten cohetes',
);
sonidoLocal.mudo = true;
sonidoPodio('victoria', 1000, 10100, false);
assert.equal(activos.size, 0);
sonidoLocal.mudo = false;
sonidoPodio('reintento', 11000, 11000, false);
assert.equal(activos.size, 0);
sonidoPodio('derrota', 12000, 12000, true);
assert.equal(activos.size, 3);
const total = comienzos.length;
for (let t = 0; t < 9000; t += 40) sonidoPodio('derrota', 12000, 12000 + t, true);
assert.equal(comienzos.length, total, 'Movimiento reducido sin cohetes repetidos');
detenerPodio();
assert.equal(activos.size, 0);
console.log('OK podios, efectos, música, silencios y movimiento reducido');
