import './binario.ts';
import { ajustes } from '../src/base/parametros.ts';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { crearMesa } from './mesa.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { codificar } from '../src/motor/comandos.ts';
import { foto, reconstruir } from '../src/red/mensajes.ts';
import { esAlta, esMensaje } from '../src/red/protocolo.ts';
import { medidas } from '../src/red/medidas.ts';
import { CanalWebRTC } from '../src/red/webrtc.ts';
import { EnlaceMemoria } from '../src/red/memoria.ts';
import { compensacion } from '../src/red/latencia.ts';
import { equipo } from '../src/juego/equipo.ts';

// Mismo formato v11 incluso con clientes que no conocen el contrato nuevo.
class ConexionSimulada extends EventEmitter {
  open = true;
  dataChannel = { bufferedAmount: 90 };
  send(m: unknown) {
    this.emit('data', m);
  }
  close() {
    this.open = false;
    this.emit('close');
  }
}
const conexion = new ConexionSimulada();
const canal = new CanalWebRTC(conexion);
const recibidos: unknown[] = [];
const cancelar = canal.alRecibir((m) => recibidos.push(m));
assert.equal(canal.pendientes, 90);
canal.enviar(codificar({ tipo: 'mover', x: 1, y: 0, distancia: 25, secuencia: 5 }));
canal.enviar(codificar({ tipo: 'disparar', x: 1, y: 0 }));
cancelar();
canal.enviar({ tocar: true });
assert.deepEqual(recibidos, [{ mov: [1, 0, 25], seq: 5 }, { tiro: [1, 0] }]);
let cierres = 0;
canal.alCerrar(() => cierres++);
conexion.emit('error', Error('Corte simulado'));
canal.cerrar();
assert.equal(cierres, 1);
assert(!canal.enviar({ tocar: true }));
assert.equal(conexion.listenerCount('data'), 0);

const { sala, clientes, anfitrion, avanzarRed, publicar } = crearMesa(4);
const tercero = clientes[2];
let previas = 0;
const rtts = clientes.map(() => new Set<number>());
for (let paso = 0; paso < 140; paso++) {
  if (paso === 43) {
    tercero.red.interrumpir();
    previas = tercero.completas;
    assert.equal(tercero.red.anfitrion.pendientes, 0);
    assert(!tercero.red.invitado.enviar({ tiro: [0, 1] }));
  }
  if (paso === 50) {
    assert.equal(tercero.completas, previas);
    tercero.red.reanudar();
  }
  if (paso === 57)
    assert.equal(
      tercero.completas,
      previas + 1,
      'Reanudar exige una foto inmediata entre dos segundos enteros',
    );
  for (const [i, c] of clientes.entries()) {
    const valor = medidas.get(c.red.anfitrion)?.rtt;
    if (valor != null) rtts[i].add(valor);
    const a = paso / 10 + i;
    c.red.invitado.enviar({ mov: [Math.cos(a), Math.sin(a), 20], seq: paso });
    if (paso % 14 === i) c.red.invitado.enviar({ tiro: [Math.cos(a), Math.sin(a)] });
  }
  avanzarRed(50);
  simularIntervalo(anfitrion, 0.05);
  publicar();
}
// Vaciar órdenes, publicar una última foto y vaciar el sentido inverso.
avanzarRed(500);
simularIntervalo(anfitrion, 0.25);
publicar();
avanzarRed(500);
const estado = foto(anfitrion);

// Un cliente antiguo puede omitir la versión de sucesos. El JSON recibido no tiene tipos.
const alta = { nombre: 'Azul', perfil: 1 };
assert(esAlta(alta));
assert(esMensaje({ entrada: alta }));
assert(esMensaje({ numero: 2, estado }));
assert(esMensaje({ numero: 2, delta: {}, filas: [] }));
for (const dato of [
  null,
  [],
  {},
  { numero: '2', estado },
  { numero: 2, delta: {} },
  { entrada: { ...alta, perfil: 6 } },
  { numero: 2, estado, sucesos: 'ruido' },
]) {
  assert(!esMensaje(dato));
}
for (const fila of [
  ['jugadores', 10, {}],
  ['otro', 0, {}],
  ['nubes', 0, null],
]) {
  const dato: unknown = { numero: 2, delta: {}, filas: [fila] };
  assert(esMensaje(dato));
  assert.equal(reconstruir(estado, dato), null);
}
const puntos = estado.jugadores[0].tantos;
const copiaModificada = reconstruir(estado, {
  numero: 2,
  delta: {},
  filas: [['jugadores', 0, { tantos: puntos + 10 }]],
});
assert(copiaModificada);
assert.equal(copiaModificada.jugadores[0].tantos, puntos + 10);
assert.equal(estado.jugadores[0].tantos, puntos);
console.log('OK altas, mensajes incompletos y reconstrucción sin mutar la base');
for (const [i, c] of clientes.entries()) {
  const copia = c.sesion.enlace.baseRecibida;
  assert(c.entradas > 0 && c.completas >= 7 && c.deltas > 60);
  assert(rtts[i].size >= 2);
  assert(compensacion(c.red.anfitrion) > 0);
  assert.equal(c.sesion.partida.heroe.numero, i + 2);
  assert.equal(c.sesion.partida.tiempo, estado.t);
  assert.deepEqual(copia, estado);
  for (const p of equipo(c.sesion)) {
    const q = estado.jugadores.find((j) => j.numero === p.numero);
    assert(q);
    assert.deepEqual([p.x, p.y, p.vidas, p.tantos], [q.x, q.y, q.vidas, q.tantos]);
  }
  assert(estado.jugadores[i + 1].ficha.tiros > 0);
}
console.log(
  'OK tres réplicas convergen tras cortes y RTT variables en ms',
  rtts.map((r) => [Math.round(Math.min(...r)), Math.round(Math.max(...r))]),
);
const quinto = new EnlaceMemoria(() => 0);
sala.aceptar(quinto.anfitrion);
let error: string | undefined;
quinto.invitado.alRecibir((m) => {
  assert(esMensaje(m));
  error = m.error;
});
quinto.invitado.enviar({ nombre: 'Quinto', perfil: 1 });
quinto.avanzar(0);
assert(error);
tercero.red.invitado.cerrar();
assert.equal(sala.enlaces.size, 2);
assert(!anfitrion.nubes.some((n) => n.autor === 4));
assert.equal(equipo(anfitrion).length, 3);
sala.cerrar();
assert.equal(sala.canales.size, 0);
assert.equal(equipo(anfitrion).length, 1);
assert(clientes.every((c) => !c.red.invitado.abierto));
assert(!quinto.invitado.abierto);
console.log(
  'OK protocolo v11, identidad, cierre, límite de participantes y fin al salir el anfitrión',
);

// El envío omitido por congestión no cambia la base diferencial del canal.
for (const cantidad of [2, 10]) {
  const lenta = crearMesa(cantidad);
  const receptor = lenta.clientes[0];
  lenta.publicar();
  lenta.avanzarRed(150);
  const mensajes = receptor.completas + receptor.deltas;
  receptor.red.anfitrion.enviar({
    entrada: { nombre: 'Prueba', perfil: 0, relleno: 'x'.repeat(ajustes.red.limiteColaBytes) },
  });
  lenta.anfitrion.partida.heroe.tantos = 17;
  lenta.publicar();
  lenta.avanzarRed(150);
  assert.equal(receptor.completas + receptor.deltas, mensajes);
  lenta.publicar();
  lenta.avanzarRed(150);
  assert.equal(receptor.deltas, 1);
  assert.equal(receptor.sesion.extras[0].tantos, 17);
  for (const c of lenta.clientes) {
    assert.equal(c.sesion.extras[0].tantos, 17);
    assert.equal(c.sesion.extras.length, cantidad - 1);
  }
  lenta.sala.cerrar();
}
console.log('OK la cola congestionada conserva la última base confirmada por el transporte');

const avisos = crearMesa(4);
for (const c of avisos.clientes) {
  c.total = 0;
  c.sesion.eventos.suscribir({
    reaccion: (actor, n) => {
      assert.equal(n, 2);
      assert.equal(actor.idEntidad, avisos.anfitrion.vecinos[1].idEntidad);
      c.total++;
    },
  });
}
avisos.anfitrion.eventos.emitir('reaccion', avisos.anfitrion.vecinos[1], 2);
avisos.publicar();
avisos.avanzarRed(400);
for (const c of avisos.clientes) assert.equal(c.total, 1);
console.log('OK tres invitados identifican al actor y descartan reenvíos');
