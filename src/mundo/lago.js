import { lago, enLago } from './agua.js';
/** Natación, velocidad y persecución de cocodrilos. */

import { Paso } from '../base/parametros.js';
import { llueve } from './clima.js';
import { distancia } from './colisiones.js';
import { equipo, conJugador } from '../juego/equipo.js';
import { tumbar } from '../juego/vidas.js';
const excursionistas = [
  [346, 305],
  [721, 194],
  [1190, 394],
  [192, 628],
  [641, 798],
  [1350, 807],
];
const arboles = [
  [110, 208],
  [331, 204],
  [899, 192],
  [1240, 238],
  [1400, 468],
  [1232, 715],
  [485, 791],
  [157, 772],
  [353, 581],
  [110, 384],
].map(([x, y]) => [x - 30, y - 21, 60, 42]);

const velocidad = (sesion, p) =>
  Paso * (enLago(sesion, p) ? 0.6 : 1) * (llueve(sesion, p) ? 0.7 : 1);

export function nuevoCoco(sesion, p) {
  let sitio;
  for (let i = 0; i < 20; i++) {
    const a = sesion.azar() * Math.PI * 2;
    const r = Math.sqrt(sesion.azar()) * 0.9;
    sitio = {
      x: lago.x + Math.cos(a) * lago.rx * r,
      y: lago.y + Math.sin(a) * lago.ry * r,
    };
    if (distancia(p, sitio) > 170) {
      break;
    }
  }
  if (distancia(p, sitio) < 135) {
    sitio = {
      x: lago.x + (p.x > lago.x ? -225 : 225),
      y: lago.y,
    };
  }
  return {
    ...sitio,
    objetivo: p.numero,
    angulo: 0,
    inicio: sesion.partida.tiempo,
  };
}

export function actividadLago(sesion, dt) {
  const jugadores = equipo(sesion);
  for (const p of jugadores) {
    const nadando = enLago(sesion, p) && !p.d && !p.reto;
    p.nado = nadando ? (p.nado || 0) + dt : 0;
    if (p.nado >= 3 - 1e-8 && !sesion.terreno.cocodrilos.some((c) => c.objetivo === p.numero)) {
      sesion.terreno.cocodrilos.push(nuevoCoco(sesion, p));
    }
  }
  for (let i = sesion.terreno.cocodrilos.length - 1; i >= 0; i--) {
    const c = sesion.terreno.cocodrilos[i];
    const p = jugadores.find((q) => q.numero === c.objetivo);
    if (!p?.nado) {
      sesion.terreno.cocodrilos.splice(i, 1);
      continue;
    }
    c.angulo = Math.atan2(p.y - c.y, p.x - c.x);
    const paso = Math.min(distancia(c, p), 235 * dt);
    c.x += paso * Math.cos(c.angulo);
    c.y += paso * Math.sin(c.angulo);
    if (distancia(c, p) <= 38 && !p.escudo) {
      sesion.terreno.cocodrilos.splice(i, 1);
      p.mordisco = sesion.partida.tiempo + 0.92;
      p.nado = 0;
      conJugador(sesion, p, () => tumbar(sesion, 1.65));
    }
  }
}
export { arboles, velocidad, excursionistas };
