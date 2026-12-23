import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { Sala } from './sala.mjs';
import { crearServidor, iniciar, desempaquetar, empaquetar } from './obj/juego.mjs';

const nivel = ['casa', 'feria', 'parque'].indexOf(process.argv[2]);
if (nivel < 0) throw Error('nivel');
if (process.argv.includes('--actual')) {
  const server = crearServidor('');
  const url = await server.abrir();
  const listas = new WeakSet();
  setInterval(() => {
    for (const p of server.salas.values())
      if (!listas.has(p)) {
        listas.add(p);
        iniciar(p.sesion, [0, 3, 5][nivel]);
      }
  }, 10);
  console.log(url);
} else {
  const http = createServer((req, res) => res.writeHead(404).end());
  const ws = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
    perMessageDeflate: {
      threshold: 384,
      serverNoContextTakeover: true,
      clientNoContextTakeover: true,
      zlibDeflateOptions: { level: 1, memLevel: 5 },
    },
  });
  const grupos = new Map();
  http.listen(0, '127.0.0.1', () => {
    const url = 'http://127.0.0.1:' + http.address().port;
    http.on('upgrade', (req, socket, head) => {
      if (
        req.url !== '/partida' ||
        req.headers.origin !== url ||
        req.headers.host !== url.slice(7) ||
        ws.clients.size >= 510
      )
        return socket.destroy();
      ws.handleUpgrade(req, socket, head, (c) => ws.emit('connection', c));
    });
    console.log(url);
  });
  ws.on('connection', (c) => {
    let g,
      id,
      i = -1,
      desde = 0,
      contador = 0;
    const timeout = setTimeout(() => c.terminate(), 5000);
    c.on('error', () => c.terminate());
    c.on('close', () => {
      clearTimeout(timeout);
      if (i >= 0) {
        g.s.baja(i);
        g.clientes[i] = null;
        if (!g.s.cantidad) grupos.delete(id);
      }
    });
    c.on('message', (bytes, binario) => {
      try {
        const ahora = performance.now();
        if (ahora - desde >= 1000) {
          desde = ahora;
          contador = 0;
        }
        if (!binario || ++contador > 150) return c.terminate();
        const m = desempaquetar(bytes);
        if (!g) {
          const { nombre, perfil } = m.alta;
          if (
            typeof nombre !== 'string' ||
            !nombre.length ||
            nombre.length > 16 ||
            !Number.isInteger(perfil) ||
            perfil < 0 ||
            perfil > 3
          )
            return c.terminate();
          if (m.op === 'crear' && grupos.size < 50) {
            do id = String(10000 + Math.floor(Math.random() * 90000));
            while (grupos.has(id));
            g = { s: new Sala(nivel), clientes: [] };
            grupos.set(id, g);
          } else if (m.op === 'unir' && grupos.has(m.codigo)) {
            id = m.codigo;
            g = grupos.get(id);
          } else return c.terminate();
          i = g.s.alta(nombre, perfil);
          if (i < 0) return c.terminate();
          clearTimeout(timeout);
          g.clientes[i] = c;
          c.send(empaquetar({ codigo: id, llave: crypto.randomUUID() }));
        } else if (m.op === 'salir') c.close();
        else if (Number.isFinite(m.ping)) c.send(empaquetar({ pong: m.ping }));
        else if (m.tocar !== true && m.especial !== true) g.s.orden(i, m);
      } catch {
        c.terminate();
      }
    });
  });
  const inicio = performance.now();
  let ultimo = 0;
  function reloj() {
    const actual = Math.floor(((performance.now() - inicio) * 60) / 1000);
    if (actual > ultimo) {
      const pasos = Math.min(6, actual - ultimo);
      ultimo = actual;
      for (const { s, clientes } of grupos.values()) {
        const anterior = Math.floor(s.paso / 3);
        for (let i = 0; i < pasos; i++) s.avanzar();
        if (Math.floor(s.paso / 3) !== anterior)
          s.publicar((i, b) => {
            const c = clientes[i];
            if (c.bufferedAmount > 256 * 1024) c.terminate();
            else if (c.readyState === 1) c.send(b);
          });
      }
    }
    const siguiente = inicio + ((ultimo + 1) * 1000) / 60;
    setTimeout(reloj, Math.max(1, Math.ceil(siguiente - performance.now())));
  }
  reloj();
}
setInterval(() => {
  const { user, system } = process.cpuUsage();
  console.log(JSON.stringify({ cpu: (user + system) / 1000, rss: process.memoryUsage.rss() }));
}, 500);
