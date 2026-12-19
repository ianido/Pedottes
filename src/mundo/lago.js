/** Natación, velocidad y persecución de cocodrilos. */
import { terreno, partida } from '../base/estado.js';
import { Paso } from '../base/recursos.js';
import { llueve } from './clima.js';
import { distancia } from './colisiones.js';
import { equipo, conJugador } from '../juego/equipo.js';
import { tumbar } from '../juego/vidas.js';

// El borde de la elipse se comparte entre dibujo, física, predicción y reapariciones.
const lago = {
  x: 778,
  y: 501,
  rx: 322,
  ry: 190,
};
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

export function dentroAgua(x, y, margen = 0) {
  const extra = terreno.clima?.crecida || 0;
  return (
    ((x - lago.x) / (lago.rx + margen + 78 * extra)) ** 2 +
      ((y - lago.y) / (lago.ry + margen + 58 * extra)) ** 2 <=
    1
  );
}
const enLago = (p) => !!terreno.mundo?.agua && partida.modo !== 'mini' && dentroAgua(p.x, p.y);
const tierra = (x, y) => !terreno.mundo?.agua || !dentroAgua(x, y, 42);
const velocidad = (p) => Paso * (enLago(p) ? 0.6 : 1) * (llueve(p) ? 0.7 : 1);

export function nuevoCoco(p) {
  let sitio;
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.9;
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
    inicio: partida.tiempo,
  };
}

export function actividadLago(dt) {
  const jugadores = equipo();
  for (const p of jugadores) {
    const nadando = enLago(p) && !p.d && !p.reto;
    p.nado = nadando ? (p.nado || 0) + dt : 0;
    if (p.nado >= 3 - 1e-8 && !terreno.cocodrilos.some((c) => c.objetivo === p.numero)) {
      terreno.cocodrilos.push(nuevoCoco(p));
    }
  }
  for (let i = terreno.cocodrilos.length - 1; i >= 0; i--) {
    const c = terreno.cocodrilos[i];
    const p = jugadores.find((q) => q.numero === c.objetivo);
    if (!p?.nado) {
      terreno.cocodrilos.splice(i, 1);
      continue;
    }
    c.angulo = Math.atan2(p.y - c.y, p.x - c.x);
    const paso = Math.min(distancia(c, p), 235 * dt);
    c.x += paso * Math.cos(c.angulo);
    c.y += paso * Math.sin(c.angulo);
    if (distancia(c, p) <= 38 && !p.escudo) {
      terreno.cocodrilos.splice(i, 1);
      p.mordisco = partida.tiempo + 0.92;
      p.nado = 0;
      conJugador(p, () => tumbar(1.65));
    }
  }
}
export { enLago, lago, arboles, velocidad, tierra, excursionistas };
