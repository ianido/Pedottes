/** Posiciones elegibles para compensar disparos remotos. */

import { ajustes } from '../base/parametros.js';
import { equipo } from '../juego/equipo.ts';

export function registrarPosiciones(sesion) {
  const cuerpos = new Map();
  for (const q of [...equipo(sesion), ...sesion.vecinos]) {
    if (!q.d && !q.reto && !q.escudo && !q.entrada) {
      cuerpos.set(q, {
        x: q.x,
        y: q.y,
      });
    }
  }
  sesion.historial.push({
    t: sesion.partida.tiempo,
    cuerpos,
  });
  while (
    sesion.historial.length &&
    sesion.historial[0].t < sesion.partida.tiempo - (ajustes.red.compensacionMaximaMs + 70) / 1000
  ) {
    sesion.historial.shift();
  }
}
