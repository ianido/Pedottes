import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { strict as assert } from 'node:assert';
import { WebSocket } from 'ws';
import { desempaquetar, empaquetar, leerInstantanea, SesionJuego } from './obj/juego.mjs';
import { setTimeout as dormir } from 'node:timers/promises';

const limite = () => AbortSignal.timeout(5000);
const hijo = spawn('dotnet', ['bin/Release/net10.0/Piloto.dll', 'feria'], {
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'inherit'],
});
const consola = createInterface({ input: hijo.stdout });
const sockets = [];
try {
  const [url] = await once(consola, 'line', { signal: limite() });
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);
  const tablero = await fetch(url);
  assert((await tablero.text()).includes('data-piloto="local"'));
  const ws = url.replace('http', 'ws') + '/partida';
  await once(new WebSocket(ws, { origin: 'https://otro.invalid' }), 'error', { signal: limite() });
  async function conectar(comprimir = true) {
    const c = new WebSocket(ws, { origin: url, perMessageDeflate: comprimir });
    sockets.push(c);
    await once(c, 'open', { signal: limite() });
    assert.equal(c.extensions.includes('permessage-deflate'), comprimir);
    return c;
  }
  const alta = { nombre: 'Ángel', perfil: 2 };
  const crear = { op: 'crear', alta };
  for (const b of [
    'texto',
    Buffer.from([0xd1, 8, 42]),
    Buffer.from([0xd0, 8, 0]),
    Buffer.alloc(1025),
    empaquetar({ op: 'unir', codigo: '00000', alta }),
    empaquetar({ op: 'crear', alta: { ...alta, perfil: 42 } }),
  ]) {
    const c = await conectar();
    c.send(b);
    await once(c, 'close', { signal: limite() });
  }
  async function altaJugador(codigo, comprimir = true) {
    const c = await conectar(comprimir);
    const s = new SesionJuego();
    const p = { c };
    c.on('message', (b) => {
      const m = desempaquetar(b);
      if (m.codigo) {
        assert(m.llave?.length > 0, 'CanalPiloto exige una llave para habilitar el canal');
        p.codigo = m.codigo;
        return;
      }
      const info = leerInstantanea(s, m);
      assert(info);
      p.j = info.jugadorLocal;
      p.estado = info.estado;
    });
    c.send(empaquetar(codigo ? { op: 'unir', codigo, alta } : crear));
    await once(c, 'message', { signal: limite() });
    assert.match(p.codigo, /^[0-9]{5}$/);
    return p;
  }
  async function hasta(cond) {
    const signal = limite();
    while (!cond()) await dormir(10, undefined, { signal });
  }
  const uno = await altaJugador();
  const dos = await altaJugador(uno.codigo, false);
  const otra = await altaJugador();
  assert.notEqual(uno.codigo, otra.codigo);
  await hasta(() => uno.estado?.jugadores.length === 2 && otra.j && dos.j);
  assert.equal(uno.estado.sala, 3);
  assert.equal(otra.estado.jugadores.length, 1);
  assert.equal(uno.j.nombre, alta.nombre);
  const x = uno.j.x;
  uno.c.send(empaquetar({ mov: [1, 0, 65], seq: 128, numero: 2 }));
  uno.c.send(empaquetar({ tiro: [1, 0] }));
  await hasta(() => uno.j.seq === 128 && uno.j.x !== x);
  assert.equal(dos.j.seq, 0);
  assert.equal(otra.j.seq, 0);
  assert.equal(dos.j.numero, 2);
  for (let i = 2; i < 10; i++) await altaJugador(uno.codigo);
  const extra = await conectar();
  extra.send(empaquetar({ op: 'unir', codigo: uno.codigo, alta }));
  await once(extra, 'close', { signal: limite() });
  await hasta(() => dos.estado.jugadores.length === 10);
  uno.c.send(empaquetar({ op: 'salir' }));
  await hasta(() => dos.estado.jugadores.length === 9);
  const nuevo = await altaJugador(dos.codigo);
  await hasta(() => nuevo.j && dos.estado.jugadores.length === 10);
  assert.equal(nuevo.j.numero, 1);
  assert.equal(dos.j.numero, 2);
  console.log(
    'OK Kestrel, HTML local, sala con y sin compresión, origen, PD1 inválido, cupo, identidad, movimiento, dos salas, salida y sustitución.',
  );
} finally {
  for (const c of sockets) c.terminate();
  consola.close();
  if (hijo.exitCode == null && hijo.signalCode == null) {
    const fin = once(hijo, 'exit');
    hijo.kill();
    await fin;
  }
}
