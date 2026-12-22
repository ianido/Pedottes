import { empaquetar, desempaquetar } from '../src/red/binario.ts';
/** Nueve clientes sin dibujo para medir el décimo en el navegador del desarrollador. */
import { WebSocket } from 'ws';
import { iniciar } from '../src/juego/salas.ts';
import { solucion } from '../src/juego/retos.ts';
import { versionSucesos } from '../src/red/sucesos.ts';
import type { crearServidor } from './servidor.ts';

export function ensayarFeria(server: ReturnType<typeof crearServidor>, url: string) {
  const iniciadas = new WeakSet<object>();
  const nombres = ['Mar', 'Sol', 'Cielo', 'Violeta', 'Rojo', 'Verde', 'Luz', 'Azul', 'Oro'];
  const revisar = setInterval(() => {
    for (const partida of server.salas.values()) {
      if (iniciadas.has(partida)) continue;
      iniciadas.add(partida);
      const s = partida.sesion;
      const creador = s.partida.heroe;
      iniciar(s, 3);
      const bots = nombres.map((nombre, i) => {
        const c = new WebSocket(url.replace('http:', 'ws:') + '/partida', { origin: url });
        c.on('error', () => c.terminate());
        c.once('open', () =>
          c.send(
            empaquetar({
              op: 'unir',
              codigo: partida.codigo,
              alta: { nombre, perfil: i % 4, versionSucesos },
            }),
          ),
        );
        c.on('message', (bytes) => {
          if (!Buffer.isBuffer(bytes)) return;
          const m = desempaquetar(bytes);
          if (m && typeof m === 'object' && 'ping' in m && c.readyState === WebSocket.OPEN)
            c.send(empaquetar({ pong: m.ping }));
        });
        return c;
      });
      let seq = 0;
      const mover = setInterval(() => {
        if (
          !server.salas.has(partida.codigo) ||
          s.partida.heroe !== creador ||
          !partida.plazas.size
        ) {
          clearInterval(mover);
          for (const c of bots) {
            if (c.readyState === WebSocket.OPEN) c.send(empaquetar({ op: 'salir' }));
            c.close();
          }
          return;
        }
        seq++;
        for (const [i, c] of bots.entries()) {
          if (c.readyState !== WebSocket.OPEN) continue;
          const p = s.extras.find((p) => p.nombre === nombres[i]);
          if (!p) continue;
          if (p.reto) {
            if (seq % 30 === 0) c.send(empaquetar({ resultado: solucion(p.reto) }));
            continue;
          }
          const a = seq / 65 + i * 1.8;
          const x = Math.cos(a),
            y = Math.sin(a);
          c.send(empaquetar({ mov: [x, y, 65], seq }));
          if (seq % 15 === i) c.send(empaquetar({ tiro: [x, y] }));
        }
      }, 1000 / 30);
      mover.unref();
    }
  }, 50);
  revisar.unref();
}
