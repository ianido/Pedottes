import type { Transporte } from '../motor/estado.ts';
export type { Transporte };
class Senal<T = void> {
  private oyentes = new Set<(valor: T) => void>();
  escuchar = (accion: (valor: T) => void) => {
    this.oyentes.add(accion);
    return () => {
      this.oyentes.delete(accion);
    };
  };
  emitir(valor: T) {
    for (const oyente of this.oyentes) oyente(valor);
  }
  limpiar() {
    this.oyentes.clear();
  }
}

/** Los adaptadores comparten la entrega y la liberación de los suscriptores. */
export abstract class Canal implements Transporte {
  private datos = new Senal<unknown>();
  private final = new Senal();
  private retorno = new Senal();
  protected terminado = false;
  abstract get abierto(): boolean;
  abstract get pendientes(): number;
  abstract enviar(mensaje: unknown): boolean;
  abstract cerrar(): void;
  alRecibir = this.datos.escuchar;
  alCerrar = this.final.escuchar;
  alReanudar = this.retorno.escuchar;
  protected recibir(mensaje: unknown) {
    if (this.abierto) this.datos.emitir(mensaje);
  }
  protected reanudar() {
    if (this.abierto) this.retorno.emitir();
  }
  protected finalizar() {
    if (this.terminado) return;
    this.terminado = true;
    this.datos.limpiar();
    this.retorno.limpiar();
    try {
      this.final.emitir();
    } finally {
      this.final.limpiar();
    }
  }
}
