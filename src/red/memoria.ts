import { Canal } from './transporte.ts';

type Paquete = { entrega: number; json: string; bytes: number };
type Demora = (ahoraMs: number) => number;
const codificador = new TextEncoder();

/** Reloj virtual por pareja. Cada extremo tiene su propia cola de salida FIFO. */
class Extremo extends Canal {
  destino!: Extremo;
  private cola: Paquete[] = [];
  private bytes = 0;
  private conectado = true;
  constructor(
    private ahora: () => number,
    private demora: Demora,
  ) {
    super();
  }
  get abierto() {
    return !this.terminado && this.conectado;
  }
  get pendientes() {
    return this.bytes;
  }
  enviar(mensaje: unknown) {
    if (!this.abierto) return false;
    const json = JSON.stringify(mensaje);
    const bytes = codificador.encode(json).length;
    const ahora = this.ahora();
    const plazo = this.demora(ahora);
    if (!Number.isFinite(plazo) || plazo < 0) throw RangeError('Demora inválida');
    const entrega = Math.max(ahora + plazo, this.cola.at(-1)?.entrega ?? 0);
    this.cola.push({ entrega, json, bytes });
    this.bytes += bytes;
    return true;
  }
  get proxima() {
    return this.cola[0]?.entrega ?? Infinity;
  }
  entregar() {
    const paquete = this.cola.shift()!;
    this.bytes -= paquete.bytes;
    this.destino.recibir(JSON.parse(paquete.json));
  }
  cortar() {
    this.conectado = false;
    this.cola = [];
    this.bytes = 0;
  }
  reconectar() {
    this.conectado = true;
  }
  avisar() {
    this.reanudar();
  }
  cerrar() {
    if (this.terminado) return;
    this.cortar();
    this.destino.cortar();
    try {
      this.finalizar();
    } finally {
      this.destino.finalizar();
    }
  }
}

/** Los cortes temporales descartan paquetes en vuelo. El cierre definitivo destruye ambos extremos. */
export class EnlaceMemoria {
  private reloj = 0;
  readonly anfitrion: Extremo;
  readonly invitado: Extremo;
  constructor(ida: Demora, vuelta: Demora = ida) {
    this.anfitrion = new Extremo(() => this.reloj, ida);
    this.invitado = new Extremo(() => this.reloj, vuelta);
    this.anfitrion.destino = this.invitado;
    this.invitado.destino = this.anfitrion;
  }
  get ahora() {
    return this.reloj;
  }
  avanzar(ms: number) {
    if (!Number.isFinite(ms) || ms < 0) throw RangeError('Intervalo inválido');
    const fin = this.reloj + ms;
    while (Math.min(this.anfitrion.proxima, this.invitado.proxima) <= fin) {
      const origen =
        this.anfitrion.proxima <= this.invitado.proxima ? this.anfitrion : this.invitado;
      this.reloj = origen.proxima;
      origen.entregar();
    }
    this.reloj = fin;
  }
  interrumpir() {
    this.anfitrion.cortar();
    this.invitado.cortar();
  }
  reanudar() {
    if (this.anfitrion.abierto) return;
    this.anfitrion.reconectar();
    this.invitado.reconectar();
    this.anfitrion.avisar();
    this.invitado.avisar();
  }
}
