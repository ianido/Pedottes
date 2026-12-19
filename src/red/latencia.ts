import type { Transporte } from './transporte.ts';
import type { Jugador, Vecino, Posicion } from '../motor/entidades.ts';
/** Interpolación visual y compensación calculada a partir del tiempo de ida y vuelta. */

import { ajustes } from '../base/parametros.ts';
import { distancia } from '../mundo/colisiones.ts';
import { medidas } from './medidas.ts';

// Interpolar solo el dibujo. Las colisiones usan siempre el estado de la simulación.
const transiciones = new WeakMap<Posicion, Posicion & { ms: number }>();
const intervaloVisual = 55;

export function visual(personaje: Posicion, ahora = performance.now()) {
  const a = transiciones.get(personaje);
  if (!a) {
    return personaje;
  }
  const f = Math.max(0, Math.min(1, (ahora - a.ms) / intervaloVisual));
  return {
    x: a.x + (personaje.x - a.x) * f,
    y: a.y + (personaje.y - a.y) * f,
  };
}

export function interpolar(
  personaje: Jugador | Vecino,
  anterior: Jugador | Vecino | undefined,
  ms: number,
) {
  if (
    !anterior ||
    ('tipo' in personaje ? personaje.tipo : null) !== ('tipo' in anterior ? anterior.tipo : null) ||
    personaje.d ||
    anterior.d ||
    ('reto' in personaje && personaje.reto) ||
    ('reto' in anterior && anterior.reto) ||
    ('aparicion' in personaje ? personaje.aparicion?.inicio : undefined) !==
      ('aparicion' in anterior ? anterior.aparicion?.inicio : undefined) ||
    distancia(personaje, anterior) > 60
  ) {
    return;
  }
  const { x, y } = visual(anterior, ms);
  transiciones.set(personaje, {
    x,
    y,
    ms,
  });
}

// El adelanto de la nube tiene un límite configurable. El motor conserva el historial.

export function compensacion(c: Transporte) {
  return Math.min(ajustes.red.compensacionMaximaMs, (medidas.get(c)?.rtt || 0) / 2);
}
export { intervaloVisual };
