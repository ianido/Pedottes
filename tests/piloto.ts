import { empaquetar, desempaquetar } from '../src/red/binario.ts';
import assert from 'node:assert/strict';
import { verificarAcceso } from './acceso.ts';
import { once } from 'node:events';
import { setTimeout as pausa } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { ensayarFeria } from '../scripts/feria.ts';
import { crearServidor } from '../scripts/servidor.ts';
import { esMensaje } from '../src/red/protocolo.ts';
import { leerInstantanea } from '../src/red/replica.ts';
import { SesionJuego } from '../src/motor/sesion.ts';
import { equipo } from '../src/juego/equipo.ts';
import { encerrar } from '../src/juego/retos.ts';
import { iniciar } from '../src/juego/salas.ts';
import { versionSucesos } from '../src/red/sucesos.ts';
import { distancia } from '../src/mundo/colisiones.ts';

import { verificarDirectorio } from './directorio.ts';
await verificarDirectorio();
await verificarAcceso();
const servidor = crearServidor('<html lang="es">');
const nombres = ['Rojo', 'Azul', 'Sol', 'Luna', 'Mar', 'Nube', 'Luz', 'Oro', 'Cielo', 'Verde'];
const alta = (i: number) => ({ nombre: nombres[i], perfil: i % 4, versionSucesos });
async function esperar(listo: () => boolean) {
  const fin = performance.now() + 4000;
  while (!listo()) {
    assert(performance.now() < fin, 'Tiempo agotado esperando estado del servidor');
    await pausa(10);
  }
}
try {
  const url = await servidor.abrir();
  const direccion = url.replace('http:', 'ws:') + '/partida';
  assert((await (await fetch(url)).text()).includes('data-piloto'));
  assert.equal((await fetch(url + '/package.json')).status, 404);
  const ajeno = new WebSocket(direccion, { origin: 'https://ejemplo.invalid' });
  await once(ajeno, 'error');
  for (const mensaje of [
    '{}',
    Buffer.from([0xd0, 0]),
    Buffer.from([0xd1, 8]),
    Buffer.alloc(1025),
  ]) {
    const c = new WebSocket(direccion, { origin: url });
    await once(c, 'open');
    c.send(mensaje);
    await once(c, 'close');
    assert.equal(servidor.salas.size, 0);
  }
  async function entrar(m: unknown, comprimir = true) {
    const socket = new WebSocket(direccion, { origin: url, perMessageDeflate: comprimir });
    const sesion = new SesionJuego();
    const cliente = {
      socket,
      codigo: '',
      llave: '',
      error: false,
      numero: 0,
      completas: 0,
      deltas: 0,
      sesion,
    };
    socket.on('message', (datos, binario) => {
      assert(binario && Buffer.isBuffer(datos));
      const m = desempaquetar(datos);
      assert(m && typeof m === 'object');
      if ('error' in m) {
        cliente.error = true;
        return;
      }
      if (
        'llave' in m &&
        typeof m.llave === 'string' &&
        'codigo' in m &&
        typeof m.codigo === 'string'
      ) {
        cliente.llave = m.llave;
        cliente.codigo = m.codigo;
        return;
      }
      if ('ping' in m) {
        socket.send(empaquetar({ pong: m.ping }));
        return;
      }
      assert(esMensaje(m));
      if (m.entrada) return;
      const foto = leerInstantanea(sesion, m);
      assert(foto);
      cliente.numero = foto.jugadorLocal.numero;
      if (m.estado) cliente.completas++;
      else cliente.deltas++;
    });
    await once(socket, 'open');
    assert.equal(socket.extensions.includes('permessage-deflate'), comprimir);
    socket.send(empaquetar(m));
    await esperar(() => !!cliente.llave || cliente.error);
    return cliente;
  }
  assert((await entrar({ op: 'unir', codigo: '00000', alta: alta(0) })).error);
  const primero = await entrar({ op: 'crear', alta: alta(0), duelo: true, fiesta: true });
  const codigo = primero.codigo;
  assert.match(codigo, /^\d{5}$/);
  const clientes = [primero];
  for (let i = 1; i < 10; i++)
    clientes.push(await entrar({ op: 'unir', codigo, alta: alta(i) }, i !== 1));
  const sala = servidor.salas.get(codigo)!;
  const s = sala.sesion;
  await esperar(() =>
    clientes.every((c) => c.deltas && c.sesion.enlace.baseRecibida?.jugadores.length === 10),
  );
  assert.equal(new Set(clientes.map((c) => c.numero)).size, 10);
  assert((await entrar({ op: 'unir', codigo, alta: alta(1) })).error);
  const otra = await entrar({ op: 'crear', alta: alta(3) });
  assert.notEqual(otra.codigo, codigo);
  assert.equal(servidor.salas.get(otra.codigo)?.sesion.extras.length, 0);
  assert((await entrar({ op: 'volver', codigo: otra.codigo, llave: primero.llave })).error);
  assert((await entrar({ op: 'volver', codigo, llave: primero.llave })).error);
  for (const c of clientes)
    c.socket.send(empaquetar({ mov: [1, 0, 40], seq: 100 + c.numero, numero: 1, vidas: 999 }));
  await esperar(() => equipo(s).every((p) => p.seq === 100 + p.numero));
  assert(equipo(s).every((p) => p.vidas === 3));
  const previo = s.partida.tiempo;
  const ultimo = clientes[9];
  ultimo.socket.terminate();
  await esperar(() => !sala.plazas.get(ultimo.llave)?.socket);
  assert((await entrar({ op: 'volver', codigo, llave: 'invalida' })).error);
  const recuperado = await entrar({ op: 'volver', codigo, llave: ultimo.llave });
  await esperar(() => recuperado.completas > 0);
  assert.equal(recuperado.numero, 10);
  assert.equal(equipo(s).length, 10);
  assert(s.partida.tiempo > previo);
  // Los diez caben en la cárcel y en la puerta. Validar también el intermedio.
  for (const p of equipo(s)) {
    p.escudo = 0;
    encerrar(s, p);
    assert(p.reto && p.x < 1530 && p.y >= 110);
  }
  s.partida.restante = 0.01;
  await esperar(() => s.partida.modo === 'puerta');
  equipo(s).forEach((p, i) =>
    Object.assign(p, { x: 1364 + (i % 4) * 47, y: 665 + Math.floor(i / 4) * 48, d: 0 }),
  );
  await esperar(() => s.partida.modo === 'resumen');
  s.partida.inicioResumen -= 7;
  await esperar(() => s.partida.modo === 'mini');
  const grupo = equipo(s);
  assert(
    grupo.every(
      (p) => p.x > 30 && p.x < 1530 && grupo.every((q) => p === q || distancia(p, q) > 43),
    ),
  );
  primero.socket.send(empaquetar({ op: 'salir' }));
  await esperar(() => equipo(s).length === 9);
  assert.equal(s.partida.heroe.numero, 2);
  iniciar(s, 1);
  assert.equal(s.partida.heroe.numero, 2);
  const sustituto = await entrar({ op: 'unir', codigo, alta: alta(0) });
  await esperar(() => sustituto.numero === 1);
  assert.equal(new Set(equipo(s).map((p) => p.numero)).size, 10);
  otra.socket.terminate();
  const aislada = servidor.salas.get(otra.codigo)!;
  await esperar(() => !aislada.plazas.get(otra.llave)?.socket);
  aislada.avanzar(performance.now() + 16000);
  await esperar(() => !servidor.salas.has(otra.codigo));
  assert(servidor.salas.has(codigo));
  // Probar el modo de carga en una sala independiente.
  for (const p of sala.plazas.values()) p.cerrar();
  await esperar(() => servidor.salas.size === 0);
  ensayarFeria(servidor, url);
  const humano = await entrar({ op: 'crear', alta: alta(0), duelo: true });
  const ensayo = servidor.salas.get(humano.codigo)!;
  await esperar(
    () => ensayo.sesion.extras.length === 9 && ensayo.sesion.extras.every((p) => p.ficha.tiros > 0),
  );
  assert.equal(ensayo.sesion.partida.sala, 3);
  humano.socket.send(empaquetar({ op: 'salir' }));
  await esperar(() => servidor.salas.size === 0);
  console.log(
    'OK piloto WebSocket · origen, 10 jugadores, rechazo del 11, órdenes, dos salas, reconexión, salida del creador, relevo, cárcel, puerta, intermedio y caducidad.',
  );
} finally {
  servidor.cerrar();
}
