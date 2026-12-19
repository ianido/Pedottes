/** Interpolación visual y compensación de proyectiles sobre el historial del anfitrión. */
import { distancia } from '../mundo/colisiones.js';
import { equipo, vecinos } from '../juego/equipo.js';
import { partida } from '../base/estado.js';
import { medidas } from './diagnostico.js';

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
const historial = [];

export function registrarPosiciones() {
  const cuerpos = new Map();
  for (const q of [...equipo(), ...vecinos]) {
    if (!q.d && !q.reto && !q.escudo && !q.entrada) {
      cuerpos.set(q, {
        x: q.x,
        y: q.y,
      });
    }
  }
  historial.push({
    t: partida.tiempo,
    cuerpos,
  });
  while (historial.length && historial[0].t < partida.tiempo - 0.22) {
    historial.shift();
  }
}
// La nube nace en la posición validada del tirador. Recupera como máximo
// 150 ms de vuelo, en pasos cortos contra las posiciones de ese instante.

export function compensacion(c) {
  return Math.min(150, (medidas.get(c)?.rtt || 0) / 2);
}
export { intervaloVisual, historial };
