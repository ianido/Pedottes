import { empaquetar, desempaquetar, empaquetarEstado } from '../src/red/binario.ts';
import type { accesoPrivado } from './acceso.ts';
/** Un proceso por piloto. Sin configuración explícita solo escucha en loopback. */
import { createServer } from 'node:http';
import { randomInt, randomUUID } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { SesionJuego } from '../src/motor/sesion.ts';
import { simularIntervalo } from '../src/motor/reloj.ts';
import { iniciar } from '../src/juego/salas.ts';
import { siguiente } from '../src/juego/minijuegos.ts';
import { Canal } from '../src/red/transporte.ts';
import { SalaRed } from '../src/red/sala.ts';
import { esAlta, type Alta } from '../src/red/protocolo.ts';
import { sondear } from '../src/red/medidas.ts';

const plazo = 15000;
class Plaza extends Canal {
  readonly tamanoMensaje = { entrada: 0, salida: 0 };
  readonly llave = randomUUID();
  socket?: WebSocket;
  vence = Infinity;
  get abierto() {
    return this.socket?.readyState === WebSocket.OPEN;
  }
  get pendientes() {
    return this.socket?.bufferedAmount ?? 0;
  }
  enviar(m: unknown) {
    return this.escribir(empaquetar(m));
  }
  enviarEstado(comun: object, personal: object) {
    return this.escribir(empaquetarEstado(comun, personal));
  }
  private escribir(bytes: Uint8Array) {
    if (!this.socket || !this.abierto) return false;
    this.tamanoMensaje.salida = bytes.length;
    this.socket.send(bytes);
    return true;
  }
  asociar(socket: WebSocket, codigo: string) {
    this.socket = socket;
    this.vence = Infinity;
    this.enviar({ codigo, llave: this.llave });
    this.reanudar();
  }
  desconectar() {
    this.socket = undefined;
    this.vence = performance.now() + plazo;
  }
  procesar(m: unknown) {
    this.recibir(m);
  }
  cerrar() {
    this.socket?.close();
    this.finalizar();
  }
}

class Partida {
  readonly sesion = new SesionJuego({ servidor: true });
  readonly red = new SalaRed(this.sesion);
  readonly plazas = new Map<string, Plaza>();
  private anterior = performance.now();
  constructor(
    readonly codigo: string,
    alta: Alta,
    duelo: boolean,
    fiesta: boolean,
  ) {
    const s = this.sesion;
    s.enlace.codigo = codigo;
    Object.assign(s.partida, { jugador: alta.nombre, perfil: alta.perfil, competitivo: duelo });
    s.entrada.fiesta = () => fiesta;
    s.entrada.preferencias = () => ({ curso: alta.curso ?? 'cuentas', traje: alta.traje ?? 0 });
    iniciar(s, 0);
    // Si se retira el primer jugador, su sucesor conserva sus propias preferencias.
    s.entrada.preferencias = () => s.partida.heroe;
  }
  entrar(socket: WebSocket, alta: Alta) {
    const p = new Plaza();
    const primero = this.plazas.size === 0;
    this.red.aceptar(p, primero);
    if (!primero) this.red.darAlta(p, alta);
    if (!this.red.enlaces.has(p)) {
      p.cerrar();
      return;
    }
    this.plazas.set(p.llave, p);
    p.alCerrar(() => this.plazas.delete(p.llave));
    p.asociar(socket, this.codigo);
    // Durante el alta el nuevo canal aún no estaba abierto.
    p.enviar({ entrada: { nombre: alta.nombre, perfil: alta.perfil } });
    return p;
  }
  avanzar(ahora: number, marcaRed = ahora) {
    for (const p of this.plazas.values()) if (ahora >= p.vence) p.cerrar();
    if (!this.plazas.size) return;
    const dt = Math.min(0.1, (ahora - this.anterior) / 1000);
    this.anterior = ahora;
    simularIntervalo(this.sesion, dt);
    siguiente(this.sesion);
    sondear(this.red.enlaces.keys(), ahora);
    this.red.publicar(marcaRed);
  }
}

export function crearServidor(pagina: string, privado?: ReturnType<typeof accesoPrivado>) {
  const juego = pagina.replace(
    '<html lang="es">',
    '<html lang="es" data-piloto="' + (privado ? 'privado' : 'local') + '">',
  );
  const salas = new Map<string, Partida>();
  const local = () => {
    const direccion = http.address();
    if (!direccion || typeof direccion === 'string') throw Error('Falta puerto');
    return '127.0.0.1:' + direccion.port;
  };
  const http = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    if (req.method === 'GET' && req.url === '/salud') {
      res.writeHead(200).end('OK');
      return;
    }
    if (req.headers.host !== (privado?.host ?? local())) {
      res.writeHead(403).end();
      return;
    }
    if (privado && req.method === 'POST' && req.url === '/entrar') {
      privado.entrar(req, res);
      return;
    }
    if (req.method !== 'GET' || req.url !== '/') {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(privado && !privado.autorizado(req) ? privado.formulario : juego);
  });
  // Comprimir estados grandes si el cliente lo negocia. Cada trama se
  // comprime por separado. Órdenes y pings pequeños evitan el coste de zlib.
  const ws = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
    perMessageDeflate: {
      serverNoContextTakeover: true,
      clientNoContextTakeover: true,
      threshold: 384,
      zlibDeflateOptions: { level: 1, memLevel: 5 },
    },
  });
  http.on('upgrade', (req, socket, head) => {
    if (
      req.url !== '/partida' ||
      req.headers.host !== (privado?.host ?? local()) ||
      req.headers.origin !== (privado?.origen ?? 'http://' + local()) ||
      (privado && !privado.autorizado(req)) ||
      ws.clients.size >= 64
    ) {
      socket.destroy();
      return;
    }
    ws.handleUpgrade(req, socket, head, (c) => ws.emit('connection', c, req));
  });
  ws.on('connection', (socket) => {
    let plaza: Plaza | undefined;
    let ventana = performance.now(),
      cantidad = 0;
    const espera = setTimeout(() => socket.terminate(), 5000);
    const rechazar = (motivo: string) => {
      socket.send(empaquetar({ error: motivo }));
      socket.close(1008);
    };
    socket.on('error', () => socket.terminate());
    socket.on('close', () => {
      clearTimeout(espera);
      if (plaza?.socket === socket) plaza.desconectar();
    });
    socket.on('message', (bytes, binario) => {
      if (socket.readyState !== WebSocket.OPEN) return;
      if (performance.now() - ventana >= 1000) {
        ventana = performance.now();
        cantidad = 0;
      }
      if (!binario || !Buffer.isBuffer(bytes) || ++cantidad > 150) return socket.close(1008);
      let m: unknown;
      try {
        m = desempaquetar(bytes);
      } catch {
        return socket.close(1007);
      }
      if (!m || typeof m !== 'object' || Array.isArray(m)) return socket.close(1008);
      if (plaza) {
        if ('op' in m && m.op === 'salir') plaza.cerrar();
        else {
          plaza.tamanoMensaje.entrada = bytes.length;
          plaza.procesar(m);
        }
        return;
      }
      if (!('op' in m)) return rechazar('Falta el alta.');
      clearTimeout(espera);
      const codigo = 'codigo' in m && typeof m.codigo === 'string' ? m.codigo : '';
      let partida = salas.get(codigo);
      if (m.op === 'volver') {
        const anterior =
          'llave' in m && typeof m.llave === 'string' ? partida?.plazas.get(m.llave) : undefined;
        if (!anterior || anterior.socket || anterior.vence <= performance.now())
          return rechazar('No se pudo reanudar.');
        anterior.asociar(socket, codigo);
        plaza = anterior;
        return;
      }
      if (!('alta' in m) || !esAlta(m.alta)) return rechazar('Datos de jugador incorrectos.');
      if (m.op === 'crear') {
        if (salas.size >= 5) return rechazar('Sin salas disponibles.');
        let id: string;
        do {
          id = String(randomInt(10000, 100000));
        } while (salas.has(id));
        partida = new Partida(
          id,
          m.alta,
          'duelo' in m && m.duelo === true,
          'fiesta' in m && m.fiesta === true,
        );
        salas.set(id, partida);
      } else if (m.op !== 'unir' || !partida || !partida.plazas.size)
        return rechazar('Código de partida incorrecto.');
      plaza = partida.entrar(socket, m.alta);
      if (!plaza) rechazar('Sala llena, en transición o con policía.');
    });
  });
  // El reloj lógico no acumula el redondeo de los temporizadores del SO.
  // La física y la caducidad usan tiempo real. Se omiten ciclos atrasados.
  const inicio = performance.now();
  let paso = 1;
  let reloj: ReturnType<typeof setTimeout>;
  function programar() {
    const espera = inicio + (paso * 1000) / 60 - performance.now();
    reloj = setTimeout(ciclo, Math.max(1, Math.ceil(espera)));
  }
  function ciclo() {
    const ahora = performance.now();
    const actual = Math.floor(((ahora - inicio) * 60) / 1000);
    if (actual >= paso) {
      paso = actual + 1;
      const marca = Math.round((actual * 1000) / 60);
      for (const [id, sala] of salas) {
        sala.avanzar(ahora, marca);
        if (!sala.plazas.size) salas.delete(id);
      }
    }
    programar();
  }
  programar();
  const latidos = setInterval(() => {
    for (const c of ws.clients) {
      if (!vivos.delete(c)) c.terminate();
      else c.ping();
    }
  }, 5000);
  const vivos = new WeakSet<WebSocket>();
  ws.on('connection', (c) => {
    vivos.add(c);
    c.on('pong', () => vivos.add(c));
  });
  return {
    salas,
    async abrir(puerto = 0, interfaz: '127.0.0.1' | '0.0.0.0' = '127.0.0.1') {
      if (interfaz === '0.0.0.0' && !privado)
        throw Error('La escucha externa requiere acceso privado');
      await new Promise<void>((resolver, rechazar) => {
        http.once('error', rechazar);
        http.listen(puerto, interfaz, resolver);
      });
      return 'http://' + local();
    },
    cerrar() {
      clearTimeout(reloj);
      clearInterval(latidos);
      for (const c of ws.clients) c.terminate();
      for (const p of salas.values()) p.red.cerrar();
      salas.clear();
      ws.close();
      http.close();
    },
  };
}
