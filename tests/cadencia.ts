/** Sondas WebSocket contra el servidor real en un proceso separado, sin dibujo ni Internet. */
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as pausa } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { crearServidor } from '../scripts/servidor.ts';
import { iniciar } from '../src/juego/salas.ts';
import { empaquetar, desempaquetar } from '../src/red/binario.ts';
import { versionSucesos } from '../src/red/sucesos.ts';

async function servir(nivel: number) {
  // Solo se cambia la fuente de azar en este proceso efímero de prueba.
  let semilla = 47;
  Math.random = () => (semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0) / 4294967296;
  const servidor = crearServidor('');
  const vistas = new WeakSet<object>();
  const preparar = setInterval(() => {
    for (const partida of servidor.salas.values()) {
      if (vistas.has(partida)) continue;
      iniciar(partida.sesion, nivel);
      vistas.add(partida);
    }
  }, 10);
  process.once('disconnect', () => {
    clearInterval(preparar);
    servidor.cerrar();
  });
  process.send!(await servidor.abrir());
}

const p95 = (m: number[]) => {
  assert(m.length);
  return +m.sort((a, b) => a - b)[Math.ceil(m.length * 0.95) - 1].toFixed(2);
};
async function medir(nivel: number, n: number) {
  const proceso = fork(new URL(import.meta.url), ['--servidor', String(nivel)]);
  const clientes: { socket: WebSocket; bytes: () => number; total: number; previo: number }[] = [];
  const intervalos: number[] = [],
    pings: number[] = [];
  let activo = false,
    inicio = Infinity,
    fin = Infinity,
    fallos = 0,
    sondas = 0;
  const bytes = () => clientes.reduce((s, c) => s + c.bytes(), 0);
  try {
    const [url] = await once(proceso, 'message', { signal: AbortSignal.timeout(8000) });
    assert(typeof url === 'string' && /^http:\/\/127\.0\.0\.1:\d+$/.test(url));
    for (let sala = 0; sala < n / 10; sala++) {
      let codigo = '';
      for (let i = 0; i < 10; i++) {
        const socket: WebSocket = new WebSocket(url.replace('http:', 'ws:') + '/partida', {
          origin: url,
          perMessageDeflate: !process.argv.includes('--sin-compresion'),
        });
        const c = { socket, bytes: (): number => 0, total: 0, previo: 0 };
        clientes.push(c);
        socket.on('upgrade', (res) => {
          const flujo = res.socket;
          c.bytes = () => flujo.bytesRead;
        });
        socket.on('error', () => fallos++);
        socket.on('close', () => fallos++);
        await once(socket, 'open', { signal: AbortSignal.timeout(4000) });
        assert.equal(
          socket.extensions.includes('permessage-deflate'),
          !process.argv.includes('--sin-compresion'),
        );
        const alta = { nombre: 'Bot' + String.fromCharCode(65 + i), perfil: i % 4, versionSucesos };
        socket.send(empaquetar({ op: codigo ? 'unir' : 'crear', alta, codigo, duelo: true }));
        const [b] = await once(socket, 'message', { signal: AbortSignal.timeout(4000) });
        const respuesta = desempaquetar(b);
        assert(
          respuesta &&
            typeof respuesta === 'object' &&
            'codigo' in respuesta &&
            typeof respuesta.codigo === 'string' &&
            'llave' in respuesta &&
            respuesta.llave,
        );
        codigo = respuesta.codigo;
        socket.on('message', (datos) => {
          assert(Buffer.isBuffer(datos));
          const m = desempaquetar(datos);
          assert(m && typeof m === 'object' && !('error' in m));
          if ('ping' in m) socket.send(empaquetar({ pong: m.ping }));
          if ('pong' in m && typeof m.pong === 'number' && m.pong >= inicio && m.pong < fin)
            pings.push(performance.now() - m.pong);
          if (!activo || !('estado' in m || 'delta' in m)) return;
          const ahora = performance.now();
          if (c.previo) intervalos.push(ahora - c.previo);
          c.previo = ahora;
          c.total++;
        });
      }
    }
    const desde = performance.now();
    let recibidos = 0;
    // Tres segundos de calentamiento, seis de medición.
    for (let t = 0; t < 270; t++) {
      if (t === 90) {
        recibidos = bytes();
        inicio = performance.now();
        activo = true;
      }
      for (const [j, c] of clientes.entries()) {
        const i = j % 10,
          a = (t * 2) / 43 + i * 1.8,
          x = Math.cos(a),
          y = Math.sin(a);
        c.socket.send(empaquetar({ mov: [x, y, 65], seq: t * 2 }));
        if (t % 15 === (2 * i) % 15) c.socket.send(empaquetar({ tiro: [x, y] }));
        if (t % 6 === i % 6) {
          c.socket.send(empaquetar({ ping: performance.now() }));
          if (activo) sondas++;
        }
      }
      await pausa(Math.max(0, desde + ((t + 1) * 1000) / 30 - performance.now()));
    }
    activo = false;
    fin = performance.now();
    const salida = bytes() - recibidos;
    await pausa(250);
    assert.equal(fallos, 0);
    assert.equal(pings.length, sondas);
    assert(salida > 0 && clientes.every((c) => c.total > 0));
    const hz = clientes.map((c) => (c.total * 1000) / (fin - inicio));
    return {
      sala: nivel + 1,
      jugadores: n,
      Hz: +(hz.reduce((a, b) => a + b, 0) / n).toFixed(2),
      minHz: +Math.min(...hz).toFixed(2),
      intervaloP95: p95(intervalos),
      pingP95: p95(pings),
      kBps: +(salida / (fin - inicio)).toFixed(2),
    };
  } finally {
    for (const c of clientes) c.socket.terminate();
    if (proceso.connected) proceso.disconnect();
  }
}
if (process.argv[2] === '--servidor') await servir(Number(process.argv[3]));
else {
  for (const nivel of [0, 3, 5]) for (const n of [10, 50]) console.log(await medir(nivel, n));
}
