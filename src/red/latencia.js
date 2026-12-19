/** Interpolación visual y compensación calculada a partir del tiempo de ida y vuelta. */

import { ajustes } from '../base/parametros.js';
import { distancia } from '../mundo/colisiones.js';
import { medidas } from './medidas.js';

// Interpolar solo el dibujo. Las colisiones usan siempre el estado de la simulación.
const transiciones = new WeakMap();
const intervaloVisual = 55;

export function visual(personaje, ahora = performance.now()) {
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

export function interpolar(personaje, anterior, ms) {
  if (
    !anterior ||
    personaje.tipo !== anterior.tipo ||
    personaje.d ||
    anterior.d ||
    personaje.reto ||
    anterior.reto ||
    personaje.aparicion?.inicio !== anterior.aparicion?.inicio ||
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

export function compensacion(c) {
  return Math.min(ajustes.red.compensacionMaximaMs, (medidas.get(c)?.rtt || 0) / 2);
}
export { intervaloVisual };
