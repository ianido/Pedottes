/** Datos de prueba completos. Construirlos no consume el azar de la partida. */
import assert from 'node:assert/strict';
import type { Vecino, Nube } from '../src/motor/entidades.ts';

export function vecino(datos: Partial<Vecino> = {}): Vecino {
  return {
    tipo: 0,
    x: 0,
    y: 0,
    dir: 1,
    d: 0,
    rumbo: 0,
    cambio: 1,
    entrada: 0,
    brillo: 0,
    pasos: [],
    recalcular: 0,
    caza: false,
    enojo: false,
    objetivo: null,
    mordida: 0,
    toques: 0,
    aviso: 0,
    pelea: 0,
    mira: 0,
    alerta: 0,
    ...datos,
  };
}

export function nubeDePrueba(datos: Partial<Nube> = {}): Nube {
  return { x: 0, y: 0, u: 0, v: 0, viento: 0, vida: 1, ...datos };
}

/** Lee el estado después de una transición que puede haber cambiado una referencia. */
export function exigir<T>(valor: T | null | undefined, que = 'dato de la prueba'): T {
  assert(valor != null, 'Falta ' + que);
  return valor;
}

// Node no despacha eventos DOM. Invocamos el manejador real con las propiedades que usa.
type Eventos = Pick<
  GlobalEventHandlersEventMap,
  | 'keydown'
  | 'keyup'
  | 'submit'
  | 'click'
  | 'mousemove'
  | 'mouseleave'
  | 'pointerdown'
  | 'pointerup'
  | 'pointercancel'
>;
export function simularEvento<K extends keyof Eventos>(
  destino: Window | HTMLElement,
  tipo: K,
  datos: Partial<Eventos[K]> = {},
) {
  const manejador: unknown = Reflect.get(destino, 'on' + tipo);
  assert(typeof manejador === 'function', 'Falta el manejador de ' + tipo);
  Reflect.apply(manejador, destino, [datos]);
}
