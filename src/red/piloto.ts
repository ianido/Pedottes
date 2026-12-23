import { empaquetar, desempaquetar } from './binario.ts';
import { Canal } from './transporte.ts';
import { ajustes } from '../base/parametros.ts';
import type { Alta } from './protocolo.ts';

// El modo clásico nunca utiliza el destino de una partida privada anterior.
export function servidorPropio() {
  return typeof document !== 'undefined' && !!document.documentElement?.dataset?.piloto;
}
export function desdeVercel() {
  return typeof location !== 'undefined' && location.origin === 'https://pedottes.vercel.app';
}
export let remoto = '';
export function elegirDestino(host: string) {
  remoto = host;
}
export function enPiloto() {
  return (
    !!remoto ||
    (typeof document !== 'undefined' &&
      ((document.documentElement?.dataset?.piloto === 'local' &&
        location.hostname === '127.0.0.1') ||
        (['privado', 'invitado'].includes(document.documentElement?.dataset?.piloto ?? '') &&
          location.protocol === 'https:')))
  );
}

export class CanalPiloto extends Canal {
  readonly tamanoMensaje = { entrada: 0, salida: 0 };
  private socket?: WebSocket;
  private llave = '';
  private codigo = '';
  private limite = 0;
  private reintento = 0;
  fallo = 'No se pudo conectar. Verifica el servidor y vuelve a intentarlo.';
  informe: string[] = [];
  get abierto() {
    return !this.terminado && this.socket?.readyState === WebSocket.OPEN && !!this.llave;
  }
  get pendientes() {
    return this.socket?.bufferedAmount ?? 0;
  }
  enviar(m: unknown) {
    if (!this.abierto) return false;
    if (!this.socket || this.pendientes > ajustes.red.limiteColaBytes) return false;
    const bytes = empaquetar(m);
    this.tamanoMensaje.salida = bytes.length;
    this.socket.send(bytes);
    return true;
  }
  iniciar(
    datos: {
      op: 'crear' | 'unir';
      alta: Alta;
      codigo: string;
      duelo: boolean;
      fiesta: boolean;
      espera: boolean;
      clave?: string;
      boleto?: string;
      invitacion?: string;
    },
    confirmar: (codigo: string) => void,
  ) {
    const externo = !!remoto || document.documentElement.dataset.piloto === 'invitado';
    const host = remoto || location.host;
    const abrir = () => {
      if (this.terminado) return;
      const protocolo = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = (this.socket = new WebSocket(
        protocolo + '//' + host + (externo ? '/sala' : '/partida'),
      ));
      socket.binaryType = 'arraybuffer';
      socket.onopen = () => {
        if (this.terminado || socket !== this.socket) return;
        socket.send(
          empaquetar(this.llave ? { op: 'volver', codigo: this.codigo, llave: this.llave } : datos),
        );
        delete datos.clave;
      };
      socket.onmessage = (e) => {
        if (this.terminado || socket !== this.socket) return;
        if (!(e.data instanceof ArrayBuffer)) {
          this.cerrar();
          return;
        }
        this.tamanoMensaje.entrada = e.data.byteLength;
        let m: unknown;
        try {
          m = desempaquetar(new Uint8Array(e.data));
        } catch {
          this.fallo = 'Formato de partida incompatible. Recarga la página.';
          this.cerrar();
          return;
        }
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
          this.fallo = 'No se pudo recuperar la conexión con la sala.';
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
    this.limite = window.setTimeout(() => this.cerrar(), externo ? 90000 : 8000);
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
