import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as pausa } from 'node:timers/promises';
import { WebSocket } from 'ws';
import type { crearServidor } from '../scripts/servidor.ts';
import { empaquetar, desempaquetar } from '../src/red/binario.ts';
import { hostRender, enlaceSala } from '../src/red/privada.ts';

const web = 'https://pedottes.vercel.app';
async function hasta(condicion: () => boolean) {
  const fin = performance.now() + 5000;
  while (!condicion()) {
    assert(performance.now() < fin, 'Tiempo de espera en la sala');
    await pausa(12);
  }
}
export async function comprobarEspera(
  servidor: ReturnType<typeof crearServidor>,
  url: string,
  host: string,
  clave: string,
) {
  const ruta = url.replace('http:', 'ws:') + '/sala';
  const render = 'https://' + host;
  assert.equal(hostRender(render + '/'), host);
  for (const v of [
    render + '/otra',
    render + '@ejemplo.org',
    render + '.org',
    'http://' + host,
    '',
    'ejemplo.org',
  ])
    assert.equal(hostRender(v), '');
  await once(new WebSocket(ruta, { origin: web + '.otro', headers: { host } }), 'error');
  const alta = { nombre: 'Sol', perfil: 0 };
  async function conectar(m: object, origin = render) {
    const c = new WebSocket(ruta, { origin, headers: { host } });
    const cliente = {
      c,
      llave: '',
      codigo: '',
      error: false,
      pase: '',
      cupo: 0,
      numero: 0,
      preparados: false,
      fotos: 0,
      jugadores: 0,
      datos: 0,
      enviar: (o: object) => c.send(empaquetar(o)),
    };
    c.on('message', (b) => {
      assert(Buffer.isBuffer(b));
      const v = desempaquetar(b);
      assert(v && typeof v === 'object');
      if ('codigo' in v && 'llave' in v) {
        cliente.llave = String(v.llave);
        cliente.codigo = String(v.codigo);
      }
      if ('error' in v) cliente.error = true;
      if ('espera' in v) {
        const e = v.espera;
        assert(
          e &&
            typeof e === 'object' &&
            'jugadores' in e &&
            Array.isArray(e.jugadores) &&
            'numero' in e &&
            'cupo' in e &&
            'preparados' in e &&
            'invitacion' in e,
        );
        cliente.jugadores = e.jugadores.length;
        cliente.numero = Number(e.numero);
        cliente.cupo = Number(e.cupo);
        cliente.preparados = !!e.preparados;
        cliente.pase = String(e.invitacion);
      }
      if ('estado' in v || 'delta' in v) cliente.fotos++;
      if ('rendimiento' in v && Array.isArray(v.rendimiento))
        cliente.datos = v.rendimiento.filter((p) => p.fps === 48 && p.porcentaje === 100).length;
      if ('ping' in v) cliente.enviar({ pong: v.ping });
    });
    await once(c, 'open');
    cliente.enviar(m);
    await hasta(() => !!cliente.llave || cliente.error);
    return cliente;
  }
  assert((await conectar({ op: 'crear', alta }, web)).error);
  assert((await conectar({ op: 'crear', alta, clave: 'invalida' }, web)).error);
  const jefe = await conectar({ op: 'crear', clave, alta, duelo: true }, web);
  await hasta(() => jefe.cupo === 10);
  const { codigo, pase } = jefe;
  assert(pase && pase !== jefe.llave);
  const enlace = enlaceSala(codigo, pase, host);
  assert(
    enlace.startsWith(render + '/invitado#') &&
      !enlace.includes(clave) &&
      !enlace.includes(jefe.llave),
  );
  const sala = servidor.salas.get(codigo)!;
  const inicio = sala.sesion.partida.tiempo;
  const unir = { op: 'unir', codigo, alta, invitacion: pase };
  assert((await conectar({ ...unir, codigo: '00000' })).error);
  assert((await conectar({ ...unir, invitacion: '' })).error);
  jefe.enviar({ op: 'cupo', valor: 2 });
  await hasta(() => jefe.cupo === 2);
  const otro = await conectar(unir);
  await hasta(() => otro.jugadores === 2);
  assert.equal(otro.pase, '');
  assert((await conectar(unir)).error);
  otro.enviar({ op: 'cupo', valor: 10 });
  otro.enviar({ op: 'expulsar', numero: 1 });
  otro.enviar({ op: 'iniciar' });
  jefe.enviar({ op: 'iniciar' });
  otro.enviar({ mov: [1, 0, 65], seq: 123 });
  await pausa(130);
  assert.equal(sala.sesion.partida.tiempo, inicio);
  assert.equal(jefe.fotos, 0);
  assert.equal(jefe.cupo, 2);
  assert.equal(jefe.jugadores, 2);
  assert.notEqual(sala.sesion.extras[0].seq, 123);
  jefe.enviar({ op: 'expulsar', numero: 2 });
  await hasta(() => otro.error && jefe.pase !== pase);
  assert((await conectar(unir)).error);
  jefe.enviar({ op: 'cupo', valor: 10 });
  await hasta(() => jefe.cupo === 10);
  const todos = [jefe];
  for (let i = 1; i < 10; i++) todos.push(await conectar({ ...unir, invitacion: jefe.pase }));
  await hasta(() => todos.every((p) => p.jugadores === 10));
  assert.equal(new Set(todos.map((p) => p.numero)).size, 10);
  for (const p of todos.slice(1)) p.enviar({ op: 'listo', valor: true });
  await hasta(() => jefe.preparados);
  todos[1].c.terminate();
  await hasta(() => !jefe.preparados);
  todos[1] = await conectar({ op: 'volver', codigo, llave: todos[1].llave });
  await hasta(() => todos[1].numero === 2);
  todos[1].enviar({ op: 'listo', valor: true });
  await hasta(() => jefe.preparados);
  jefe.enviar({ op: 'salir' });
  await hasta(() => !!todos[1].pase && todos[1].jugadores === 9);
  todos[0] = await conectar({ ...unir, invitacion: todos[1].pase });
  todos[0].enviar({ op: 'listo', valor: true });
  await hasta(() => todos[1].preparados && todos[1].jugadores === 10);
  todos[1].enviar({ op: 'iniciar' });
  await hasta(() => todos.every((p) => p.fotos > 1));
  assert(!sala.espera && sala.sesion.partida.tiempo > inicio);
  for (const p of todos) p.enviar({ op: 'fps', valor: 48 });
  await hasta(() => todos[1].datos === 10);
  assert(todos.every((p, i) => i === 1 || !p.datos));
  todos[0].enviar({ op: 'expulsar', numero: 2 });
  await pausa(60);
  assert.equal(sala.plazas.size, 10);
  todos[1].enviar({ op: 'expulsar', numero: todos[0].numero });
  await hasta(() => todos[0].error);
  await hasta(() => sala.plazas.size === 9);
  assert((await conectar({ ...unir, invitacion: todos[1].pase })).error);
  for (const p of todos.slice(1)) p.enviar({ op: 'salir' });
  await hasta(() => !servidor.salas.has(codigo));
  console.log(
    'OK 3.4 · Vercel a Render simulado, invitación, permisos, cupo, relevo, 10 listos, inicio y F3.',
  );
}
