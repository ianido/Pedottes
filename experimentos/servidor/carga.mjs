import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { strict as assert } from 'node:assert';
import { setTimeout as dormir } from 'node:timers/promises';
import { appendFileSync, writeFileSync, readFileSync } from 'node:fs';
import { WebSocket } from 'ws';
import { desempaquetar, empaquetar } from './obj/juego.mjs';
import { ordenes } from './ensayo.mjs';

const corto = process.argv.includes('--corto');
const comprimir = !process.argv.includes('--sin-compresion');
const repetir = process.argv.includes('--repetir-parque');
if (repetir) assert(comprimir && !corto);
const archivo = repetir
  ? 'obj/repeticiones.jsonl'
  : corto
    ? 'obj/corto.jsonl'
    : comprimir
      ? 'obj/carga-opt.jsonl'
      : 'obj/control-opt.jsonl';
const duracion = corto ? 2000 : 6000;
const muestras = Array.from({ length: 1000 }, (_, t) =>
  Array.from({ length: 10 }, (_, i) => ordenes(t, i)),
);
const pct = (a, p) => {
  a.sort((a, b) => a - b);
  return a[Math.ceil(a.length * p) - 1];
};
const redondear = (x) => Math.round(x * 100) / 100;
const comparar = async (motor, n, nivel, vuelta) => {
  const cs = motor === 'cs';
  const hijo = spawn(
    cs ? 'dotnet' : process.execPath,
    [
      cs ? 'bin/Release/net10.0/Piloto.dll' : 'node.mjs',
      nivel,
      '--medir',
      ...(motor === 'actual' ? ['--actual'] : []),
    ],
    { stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true },
  );
  const clientes = [],
    uso = [],
    rtt = [],
    intervalos = [];
  let activo = false,
    fallos = 0,
    bytes = 0,
    pings = 0;
  const limpiar = () => {
    if (hijo.exitCode == null && hijo.signalCode == null) hijo.kill();
  };
  process.once('exit', limpiar);
  const consola = createInterface({ input: hijo.stdout });
  let inicio = Infinity,
    fin = Infinity;
  try {
    const [url] = await once(consola, 'line', { signal: AbortSignal.timeout(15000) });
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);
    consola.on('line', (l) => {
      if (activo) uso.push({ t: performance.now(), ...JSON.parse(l) });
    });
    async function conectar(id, codigo) {
      const c = new WebSocket(url.replace('http', 'ws') + '/partida', {
        origin: url,
        perMessageDeflate: comprimir && {
          clientNoContextTakeover: true,
          serverNoContextTakeover: true,
          threshold: 384,
        },
      });
      const p = { c, id, prev: 0, total: 0, primera: false };
      c.on('upgrade', (r) => {
        p.flujo = r.socket;
      });
      clientes.push(p);
      c.on('error', () => fallos++);
      c.on('close', () => fallos++);
      let clave;
      c.on('message', (b) => {
        const t = performance.now();
        const m = desempaquetar(b);
        if (m.error) {
          fallos++;
          return;
        }
        if (m.codigo) {
          assert(m.llave?.length > 0);
          clave = m.codigo;
          return;
        }
        if (m.ping !== undefined) {
          c.send(empaquetar({ pong: m.ping }));
          return;
        }
        if (m.pong !== undefined) {
          if (m.pong >= inicio && m.pong < fin) rtt.push(t - m.pong);
          return;
        }
        if (!m.delta && !m.estado) return;
        if (m.estado) {
          assert.equal(m.estado.jugadores.length <= 10, true);
          assert(m.estado.jugadores.some((q) => q.numero === m.numero));
          if (m.estado.jugadores.length === 10) p.primera = true;
        }
        if (!activo) return;
        if (p.prev) intervalos.push(t - p.prev);
        p.prev = t;
        p.total++;
        bytes += b.length;
      });
      await once(c, 'open', { signal: AbortSignal.timeout(7000) });
      assert.equal(c.extensions.includes('permessage-deflate'), comprimir);
      c.send(
        empaquetar({
          op: codigo ? 'unir' : 'crear',
          alta: { nombre: 'Bot' + String.fromCharCode(65 + id), perfil: id % 4 },
          codigo: codigo ?? '',
          duelo: true,
        }),
      );
      await once(c, 'message', { signal: AbortSignal.timeout(7000) });
      assert(clave);
      return clave;
    }
    for (let sala = 0; sala < n / 10; sala++) {
      const id = await conectar(0);
      await Promise.all(Array.from({ length: 9 }, (_, i) => conectar(i + 1, id)));
    }
    const leidos = () => clientes.reduce((s, p) => s + p.flujo.bytesRead, 0);
    let base = 0;
    let tick = 0;
    let objetivo = performance.now();
    const calentar = corto ? 1500 : 3000;
    const vueltas = Math.round(((duracion + calentar) * 30) / 1000);
    for (; tick < vueltas; tick++) {
      if (tick === (calentar * 30) / 1000) {
        base = leidos();
        activo = true;
        inicio = performance.now();
      }
      const comandos = muestras[tick * 2];
      for (const p of clientes) {
        for (const b of comandos[p.id]) p.c.send(b);
        if (tick % 6 === p.id % 6) {
          p.c.send(empaquetar({ ping: performance.now() }));
          if (activo) pings++;
        }
      }
      objetivo += 1000 / 30;
      await dormir(Math.max(0, objetivo - performance.now()));
    }
    fin = performance.now();
    const recibidos = leidos() - base;
    activo = false;
    await dormir(250);
    assert.equal(fallos, 0, 'errores o cierres en ' + motor + ' ' + n + ' ' + nivel);
    assert(
      clientes.every((c) => c.primera && c.total > 0),
      'cliente sin estado',
    );
    assert.equal(pings, rtt.length);
    assert(uso.length >= 2);
    const primero = uso[0],
      ultimo = uso.at(-1);
    const datos = {
      motor,
      n,
      nivel,
      vuelta,
      ms: redondear(fin - inicio),
      pings,
      cpu: redondear(((ultimo.cpu - primero.cpu) * 100) / (ultimo.t - primero.t)),
      rss: redondear(Math.max(...uso.map((u) => u.rss)) / 1048576),
      hz: redondear((clientes.reduce((r, c) => r + c.total, 0) * 1000) / (fin - inicio) / n),
      comprimir,
      wire: redondear(recibidos / (fin - inicio)),
      kb: redondear(bytes / (fin - inicio)),
      p95: redondear(pct(rtt, 0.95)),
      p99: redondear(pct(rtt, 0.99)),
      estado95: redondear(pct(intervalos, 0.95)),
      estado99: redondear(pct(intervalos, 0.99)),
    };
    console.log(JSON.stringify(datos));
    appendFileSync(archivo, JSON.stringify(datos) + '\n');
  } finally {
    for (const { c } of clientes) c.terminate();
    process.removeListener('exit', limpiar);
    consola.close();
    if (hijo.exitCode == null && hijo.signalCode == null) {
      const cierre = once(hijo, 'exit');
      hijo.kill();
      await cierre;
    }
  }
};
const previos = process.argv.includes('--continuar')
  ? readFileSync(archivo, 'utf8')
      .split(/\r?\n/)
      .filter(Boolean)
      .map((l) => JSON.parse(l))
  : [];
if (!previos.length) writeFileSync(archivo, '');
const mapas = repetir ? ['parque', 'parque'] : corto ? ['feria'] : ['feria', 'casa', 'parque'];
const cargas = repetir ? [500] : corto ? [10] : [10, 50, 100, 500];
for (const [vuelta, nivel] of mapas.entries()) {
  for (const [indice, n] of cargas.entries()) {
    const orden = (vuelta + indice) % 2 ? ['cs', 'node'] : ['node', 'cs'];
    if (process.argv.includes('--actual') && n <= 50) orden.push('actual');
    for (const motor of orden) {
      if (
        previos.some(
          (p) => p.motor === motor && p.n === n && p.nivel === nivel && p.vuelta === vuelta,
        )
      )
        continue;
      console.log('Prueba', motor, n, nivel);
      await comparar(motor, n, nivel, vuelta);
    }
  }
}
