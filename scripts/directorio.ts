import { randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { accesoPrivado } from './acceso.ts';

interface Sala {
  espera: boolean;
  codigo: string;
  invitacion: string;
  soloEnlace: boolean;
  directorio: boolean;
  plazas: ReadonlyMap<string, unknown>;
  sesion: { partida: { sala: number; competitivo: boolean } };
}

type Permiso = { vence: number; op: 'crear' | 'unir'; codigo: string; pase?: string };

export class ControlNodo {
  private usados = new Map<string, number>();
  private pases = new Map<string, Permiso>();
  private anterior = performance.now();
  private uso = process.cpuUsage();
  private ciclos = 0;
  private cpu = 0;
  private hz = 0;
  private anteriorTrafico = 0;
  private kb = 0;
  constructor(
    private salas: ReadonlyMap<string, Sala>,
    private acceso: ReturnType<typeof accesoPrivado>,
    private trafico: () => number,
  ) {}
  ciclo(ahora: number) {
    this.ciclos++;
    const dt = ahora - this.anterior;
    if (dt < 1000) return;
    const cpu = process.cpuUsage();
    this.cpu = Math.round((cpu.user + cpu.system - this.uso.user - this.uso.system) / (dt * 10));
    this.hz = Math.round((this.ciclos * 1000) / dt);
    this.ciclos = 0;
    this.uso = cpu;
    const total = this.trafico();
    this.kb = Math.round((total - this.anteriorTrafico) / dt);
    this.anteriorTrafico = total;
    this.anterior = ahora;
    for (const [k, t] of this.usados) if (t < Date.now()) this.usados.delete(k);
    for (const [k, p] of this.pases) if (p.vence < Date.now()) this.pases.delete(k);
  }
  private pulso() {
    return {
      salas: this.salas.size,
      jugadores: [...this.salas.values()].reduce((a, s) => a + s.plazas.size, 0),
      cpu: this.cpu,
      hz: this.hz,
    };
  }
  ocupar(pase: unknown, op: unknown, codigo: string) {
    if (typeof pase !== 'string') return false;
    const p = this.pases.get(pase);
    this.pases.delete(pase);
    if (!p || p.vence < Date.now() || p.op !== op || p.codigo !== codigo) return false;
    if (op === 'crear') return !this.salas.has(codigo);
    const sala = this.salas.get(codigo);
    return !!sala?.espera && p.pase === sala.invitacion;
  }
  reservado(codigo: string) {
    return [...this.pases.values()].some((p) => p.op === 'crear' && p.codigo === codigo);
  }
  atender(req: IncomingMessage, res: ServerResponse) {
    const responder = (codigo: number, obj: object = {}) =>
      res.writeHead(codigo, { 'Content-Type': 'application/json' }).end(JSON.stringify(obj));
    if (req.url === '/pulso' && req.method === 'GET') {
      res.setHeader('Access-Control-Allow-Origin', 'https://pedottes.vercel.app');
      return responder(200, this.pulso());
    }
    const datos = req.headers['x-pedottes'],
      firma = req.headers['x-firma'];
    if (
      req.method !== 'POST' ||
      typeof datos !== 'string' ||
      datos.length > 768 ||
      typeof firma !== 'string' ||
      !/^[a-f0-9]{64}$/.test(firma) ||
      !timingSafeEqual(Buffer.from(firma, 'hex'), this.acceso.firmar(datos))
    )
      return responder(403);
    let m: unknown;
    try {
      m = JSON.parse(Buffer.from(datos, 'base64url').toString());
    } catch {
      return responder(400);
    }
    if (
      !m ||
      typeof m !== 'object' ||
      !('op' in m) ||
      !('t' in m) ||
      typeof m.t !== 'number' ||
      Math.abs(Date.now() - m.t) > 30000 ||
      this.usados.has(firma) ||
      this.usados.size >= 2000
    )
      return responder(403);
    this.usados.set(firma, Date.now() + 61000);
    if (m.op === 'estado')
      return responder(200, {
        ...this.pulso(),
        version: '3.4.2',
        memoria: Math.round(process.memoryUsage.rss() / 1048576),
        segundos: Math.floor(process.uptime()),
        kb: this.kb,
        bytes: this.trafico(),
        prueba: this.acceso.firmar('respuesta.' + datos).toString('hex'),
        partidas: [...this.salas.values()].map((s) => ({
          codigo: s.codigo,
          jugadores: s.plazas.size,
          espera: s.espera,
          nivel: s.sesion.partida.sala + 1,
          duelo: s.sesion.partida.competitivo,
        })),
      });
    if (
      !('id' in m) ||
      typeof m.id !== 'number' ||
      !Number.isInteger(m.id) ||
      m.id < 1 ||
      m.id > 9 ||
      this.pases.size >= 100
    )
      return responder(400);
    let codigo: string;
    let pase: string | undefined;
    if (m.op === 'crear') {
      const pendientes = [...this.pases.values()].filter((p) => p.op === 'crear').length;
      if (
        !('limite' in m) ||
        typeof m.limite !== 'number' ||
        this.salas.size + pendientes >= Math.min(5, m.limite)
      )
        return responder(409);
      do codigo = String(m.id * 10000 + randomInt(10000));
      while (this.salas.has(codigo) || this.reservado(codigo));
    } else if (m.op === 'unir' && 'codigo' in m && typeof m.codigo === 'string') {
      codigo = m.codigo;
      const sala = this.salas.get(codigo);
      if (!sala?.directorio || !sala.espera || !codigo.startsWith(String(m.id)) || sala.soloEnlace)
        return responder(404);
      pase = sala.invitacion;
    } else return responder(400);
    const boleto = randomUUID();
    this.pases.set(boleto, { vence: Date.now() + 25000, op: m.op, codigo, pase });
    return responder(200, { boleto, codigo });
  }
}
