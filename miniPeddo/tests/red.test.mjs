// Pruebas deterministas. No usan cámara, Internet, servicio de señalización ni un reloj real.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Partida, mover, direccion } from '../src/motor.mjs';
import { foto, publicar, paquete, reconstruir } from '../src/fotos.mjs';
import { Replica, visual } from '../src/replica.mjs';
import { Canal } from '../src/canal.mjs';
import { red, mundo } from '../src/ajustes.mjs';

const avanzar = (partida, ms) => {
  for (let t = 0; t < ms; t += mundo.paso) partida.paso();
};
const cerca = (a, b) => assert(Math.abs(a - b) < 0.001, a + ' no coincide con ' + b);
const derecha = { tipo: 'mover', dir: [1, 0], seq: 1 };
const tiro = { tipo: 'tiro', dir: [1, 0] };

test('el anfitrión dibuja ambas fichas en sus coordenadas al caminar y detenerse', () => {
  const m = new Partida();
  const jugadores = [m.actores[1], m.entrar()];
  avanzar(m, 100); // La marca de la orden ya es distinta de cero.
  for (const p of jugadores) m.orden(p, derecha);
  avanzar(m, 100);
  for (const p of jugadores) {
    const pos = visual(p, 200);
    cerca(pos.x, p.x);
    cerca(pos.y, p.y);
    m.orden(p, { tipo: 'mover', dir: [0, 0], seq: 2 });
  }
  avanzar(m, 50);
  cerca(visual(jugadores[0], 250).x, 173.5);
  cerca(visual(jugadores[1], 250).x, 873.5);
});

test('las diagonales conservan la velocidad y el anfitrión valida las órdenes', () => {
  const m = new Partida(),
    p = m.entrar();
  const a = { x: 200, y: 200 };
  mover(a, direccion([1, 1]), 1000);
  cerca(Math.hypot(a.x - 200, a.y - 200), mundo.velocidad);
  m.orden(p, { ...derecha, dir: [Infinity, 1] });
  assert.equal(p.seq, 0);
  m.orden(p, { ...derecha, dir: [100, 0], id: 1, puntos: 600 });
  m.orden(p, { ...derecha, dir: [-1, 0] }); // número repetido
  avanzar(m, 500);
  cerca(p.x, 850 + mundo.velocidad * 0.3);
  assert.equal(p.puntos, 0);
  assert.equal(m.actores[1].x, 150);
  m.orden(p, tiro);
  m.orden(p, tiro);
  assert.equal(m.nubes.length, 1);
  m.salir(p.id);
  assert.equal(m.nubes.length, 0);
  assert.notEqual(m.entrar().id, p.id);
});

test('un anfitrión y tres invitados reciben lo mismo aun si una cola se congestiona', () => {
  const m = new Partida();
  const clientes = Array.from({ length: 3 }, () => ({
    p: m.entrar(),
    cola: 0,
    replica: null,
    completas: 0,
    deltas: 0,
    enviar(mensaje) {
      const copia = JSON.parse(JSON.stringify(mensaje));
      if (copia.estado) this.completas++;
      else this.deltas++;
      this.replica = reconstruir(this.replica, copia);
      return true;
    },
  }));
  assert.equal(m.entrar(), null);
  m.girar = 5000;
  m.actores[0].entrada = [0, 1];
  for (let i = 0; i < 27; i++) {
    if (i === 2) m.orden(clientes[0].p, derecha);
    if (i === 3) m.orden(m.actores[1], tiro);
    clientes[1].cola = i >= 2 && i < 8 ? red.cola + 1 : 0;
    avanzar(m, 50);
    const estado = foto(m);
    for (const c of clientes) {
      const previa = c.base;
      publicar(c, estado, c.p);
      if (c.cola) assert.equal(c.base, previa);
      else assert.deepEqual(c.replica, estado);
    }
  }
  assert.equal(clientes[0].completas, 2);
  assert.equal(clientes[0].deltas - clientes[1].deltas, 6);
  const antes = foto(m);
  m.salir(clientes[1].p.id);
  const final = foto(m);
  assert.deepEqual(reconstruir(antes, paquete(antes, final)), final);
  const fallo = { cola: 0, enviar: () => false };
  publicar(fallo, final, clientes[0].p);
  assert.equal(fallo.base, undefined);
});

test('predicción, confirmación parcial y réplica sin contaminar la base', () => {
  const m = new Partida(),
    p = m.entrar(),
    r = new Replica();
  const inicial = foto(m);
  r.recibir({ estado: inicial, yo: p.id, aplicado: 0 }, 0);
  r.guardar(derecha);
  r.predecir(50);
  cerca(r.escena.actores[p.id].x, 861.75);
  assert.equal(inicial.actores[p.id].x, 850);
  m.orden(p, derecha);
  avanzar(m, 30);
  const parcial = foto(m);
  r.recibir({ ...paquete(inicial, parcial), yo: p.id, aplicado: 30 }, 50);
  cerca(r.escena.actores[p.id].x, 861.75);
  cerca(r.base.actores[p.id].x, 857.05);
  for (let seq = 2; seq <= 20; seq++) r.guardar({ ...derecha, seq });
  assert.equal(r.pendientes.length, red.pendientes);
  p.dormidoHasta = 300;
  r.recibir({ estado: foto(m), yo: p.id, aplicado: 30 }, 100);
  assert.equal(r.pendientes.length, 0);
});

test('interpolación visual continua del bot y salto instantáneo para distancias grandes', () => {
  const m = new Partida(),
    p = m.entrar(),
    r = new Replica();
  const recibir = (t) => r.recibir({ estado: foto(m), yo: p.id, aplicado: 0 }, t);
  const x = (t) => visual(r.escena.actores[0], t).x;
  recibir(0);
  m.actores[0].x = 520;
  recibir(10);
  cerca(x(10), 500);
  cerca(x(37.5), 510);
  m.actores[0].x = 540;
  recibir(37.5);
  cerca(x(37.5), 510);
  cerca(x(92.5), 540);
  m.actores[0].x = 310;
  recibir(100);
  cerca(x(100), 310);
});

test('un disparo atrasado acierta al blanco histórico y solo se cuenta una vez', () => {
  const m = new Partida(),
    p = m.entrar(),
    blanco = m.actores[1];
  p.x = 100;
  blanco.x = 155;
  m.girar = 5000;
  avanzar(m, 300);
  blanco.y = 500;
  avanzar(m, 10);
  assert.equal(m.historial.at(-1).t - m.historial[0].t, 220);
  m.orden(p, tiro, 120);
  assert.equal(m.nubes.length, 0);
  assert.equal(p.puntos, 1);
  assert.equal(blanco.y, 500);
  assert(blanco.dormidoHasta > m.t);
  avanzar(m, 1100);
  assert.equal(p.puntos, 1);
  assert(blanco.dormidoHasta <= m.t);
  m.orden(p, tiro, 999);
  cerca(m.nubes[0].x, p.x + (red.compensar * mundo.velocidadNube) / 1000);
});

test('el canal limita la compensación y responde al ping sin ejecutar órdenes', () => {
  const eventos = {},
    mensajes = [];
  const c = { open: true, on: (nombre, f) => (eventos[nombre] = f), send: (m) => mensajes.push(m) };
  const canal = new Canal(
    c,
    { sube: 0, baja: 0 },
    () => assert.fail(),
    () => {},
  );
  eventos.data({ ping: 200 });
  assert.deepEqual(mensajes, [{ pong: 200 }]);
  canal.rtt = 180;
  assert.equal(canal.adelanto, 90);
  canal.rtt = 500;
  assert.equal(canal.adelanto, 150);
});
