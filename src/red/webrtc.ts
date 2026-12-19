import { Canal } from './transporte.ts';

/** Única traducción entre el canal de datos de PeerJS y el protocolo del juego. */
export interface ConexionPeer {
  open: boolean;
  dataChannel?: { bufferedAmount: number };
  send(mensaje: unknown): void;
  close(): void;
  on(evento: string, accion: (dato: unknown) => void): void;
  off?(evento: string, accion: (dato: unknown) => void): void;
}

export class CanalWebRTC extends Canal {
  private datosPeer = (dato: unknown) => this.recibir(dato);
  private cierrePeer = () => this.cerrar();
  constructor(private conexion: ConexionPeer) {
    super();
    conexion.on('data', this.datosPeer);
    conexion.on('close', this.cierrePeer);
    conexion.on('error', this.cierrePeer);
  }
  get abierto() {
    return !this.terminado && this.conexion.open;
  }
  get pendientes() {
    return this.conexion.dataChannel?.bufferedAmount ?? 0;
  }
  enviar(mensaje: unknown) {
    if (!this.abierto) return false;
    try {
      this.conexion.send(mensaje);
      return this.abierto;
    } catch {
      this.cerrar();
      return false;
    }
  }
  cerrar() {
    if (this.terminado) return;
    const c = this.conexion;
    c.off?.('data', this.datosPeer);
    c.off?.('close', this.cierrePeer);
    c.off?.('error', this.cierrePeer);
    try {
      this.finalizar();
    } finally {
      if (c.open) c.close();
    }
  }
}
