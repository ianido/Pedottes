import assert from 'node:assert/strict';
import { empaquetar, desempaquetar } from '../src/red/binario.ts';
import { crearMesa } from './mesa.ts';
import { foto, paquete, reconstruir } from '../src/red/mensajes.ts';
import { esMensaje } from '../src/red/protocolo.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { red, medir, transmitir } from '../src/red/medidas.ts';
import { Canal } from '../src/red/transporte.ts';
// Referencia estable para una trama mínima de PD1.
assert.deepEqual([...empaquetar({ x: 0, y: 1 })], [0xd1, 8, 42, 10, 43, 11, 0]);
const muestra = {
  apodo: 'Árbol Ñandú ☃',
  texto: '',
  opciones: [
    true,
    false,
    null,
    2147483647,
    -2147483648,
    32,
    -1,
    0,
    31,
    -0.007,
    1.001,
    Math.PI,
    Number.MAX_SAFE_INTEGER,
  ],
  alto: 'ó'.repeat(2800),
};
const b = empaquetar(muestra);
const desplazado = new Uint8Array(b.length + 5);
desplazado.set(b, 3);
assert.deepEqual(desempaquetar(desplazado.subarray(3, -2)), muestra);
assert.throws(() => desempaquetar(b.subarray(0, -1)));
assert.throws(() => desempaquetar(desplazado.subarray(3)));
for (const erroneo of [
  [],
  [0xd0, 0],
  [0xd1, 3, 0],
  [0xd1, 6, 1, 0xff],
  [0xd1, 7, 0xff, 0xff, 0xff, 0xff, 0xff],
  [0xd1, 8, 42, 0, 42, 0, 0],
]) {
  assert.throws(() => desempaquetar(Uint8Array.from(erroneo)));
}
assert.throws(() => empaquetar('a'.repeat(524288)));
assert.throws(() => desempaquetar(empaquetar({ ['__proto__']: true })));
assert.throws(() => desempaquetar(Uint8Array.from([0xd1, ...Array(34).fill([7, 1]).flat(), 0])));
class Medido extends Canal {
  abierto = true;
  pendientes = 0;
  tamanoMensaje = { entrada: 0, salida: 0 };
  cerrar() {
    this.finalizar();
  }
  enviar(m: unknown) {
    this.tamanoMensaje.salida = empaquetar(m).length;
    return true;
  }
}
const c = new Medido(),
  orden = { mov: [0.707, 0, 1500], seq: 48 },
  tam = empaquetar(orden).length;
const entrada = red.entrada,
  salida = red.salida;
transmitir(c, orden);
c.tamanoMensaje.entrada = tam;
medir(c, orden);
assert.equal(red.entrada - entrada, tam);
assert.equal(red.salida - salida, tam);
for (let nivel = 0; nivel < 11; nivel++) {
  const { sala, anfitrion } = crearMesa(10, nivel);
  const a = foto(anfitrion);
  const completa = empaquetar({ estado: a, numero: 1 });
  assert(completa.length < Buffer.byteLength(JSON.stringify(a)));
  const m = desempaquetar(completa);
  assert(esMensaje(m) && m.estado);
  assert.deepEqual(m.estado, a);
  simularIntervalo(anfitrion, 0.06);
  const siguiente = foto(anfitrion);
  const d = desempaquetar(empaquetar({ ...paquete(a, siguiente), numero: 1 }));
  assert(esMensaje(d) && d.delta);
  assert.deepEqual(reconstruir(m.estado, d), siguiente);
  sala.cerrar();
}
console.log(
  'OK PD1 · once salas, diez participantes, estados y diferencias, UTF-8, números, F3 y tramas inválidas.',
);
