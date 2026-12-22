import { Canal } from './transporte.ts';
import { ajustes } from '../base/parametros.ts';
import type { Alta } from './protocolo.ts';

// Solo el servidor local marca la página. Nunca se toma una URL de la partida.
export function pilotoLocal() {
  return (
    typeof document !== 'undefined' &&
    document.documentElement?.dataset?.piloto === 'local' &&
    location.hostname === '127.0.0.1'
  );
}

export class CanalPiloto extends Canal {
  private socket?: WebSocket;
  private llave = '';
  private codigo = '';
  private limite = 0;
  private reintento = 0;
  fallo = 'Se perdió la conexión al piloto.';
  get abierto() {
    return !this.terminado && this.socket?.readyState === WebSocket.OPEN && !!this.llave;
  }
  get pendientes() {
    return this.socket?.bufferedAmount ?? 0;
  }
  enviar(m: unknown) {
    if (!this.abierto) return false;
    if (!this.socket || this.pendientes > ajustes.red.limiteColaBytes) return false;
    this.socket.send(JSON.stringify(m));
    return true;
  }
  iniciar(
    datos: { op: 'crear' | 'unir'; alta: Alta; codigo: string; duelo: boolean; fiesta: boolean },
    confirmar: (codigo: string) => void,
  ) {
    const abrir = () => {
      if (this.terminado) return;
      const socket = (this.socket = new WebSocket('ws://' + location.host + '/partida'));
      socket.onopen = () => {
        socket.send(
          JSON.stringify(
            this.llave ? { op: 'volver', codigo: this.codigo, llave: this.llave } : datos,
          ),
        );
      };
      socket.onmessage = (e) => {
        if (this.terminado || socket !== this.socket) return;
        const m: unknown = JSON.parse(e.data);
        if (!m || typeof m !== 'object') return;
        if ('error' in m) {
          this.fallo = String(m.error);
          this.cerrar();
          return;
        }
        if (
          'llave' in m &&
          typeof m.llave === 'string' &&
          'codigo' in m &&
          typeof m.codigo === 'string'
        ) {
          clearTimeout(this.limite);
          this.limite = 0;
          this.llave = m.llave;
          this.codigo = m.codigo;
          confirmar(this.codigo);
          this.reanudar();
          return;
        }
        this.recibir(m);
      };
      socket.onclose = () => {
        if (this.terminado || this.socket !== socket) return;
        if (!this.llave) {
          this.cerrar();
          return;
        }
        if (!this.limite) this.limite = window.setTimeout(() => this.cerrar(), 12000);
        this.reintento = window.setTimeout(abrir, 500);
      };
    };
    this.limite = window.setTimeout(() => this.cerrar(), 6000);
    abrir();
  }
  cerrar() {
    if (this.terminado) return;
    clearTimeout(this.limite);
    clearTimeout(this.reintento);
    this.enviar({ op: 'salir' });
    this.socket?.close();
    this.finalizar();
  }
}
