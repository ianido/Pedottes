/** Límites, obstáculos, cuerpos y línea de visión. */
import { terreno, partida } from '../base/estado.js';
import { extras, vecinos } from '../juego/equipo.js';
import { dentroAgua } from './lago.js';
const rumbos = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

export function libre(x, y, r) {
  if (!(x >= 30 + r && x <= 1530 - r && y >= 110 + r && y <= 900 - r)) {
    return false;
  }
  for (let i = 0; i < terreno.muebles.length; i++) {
    const m = terreno.muebles[i];
    if (x > m[0] - r && x < m[0] + m[2] + r && y > m[1] - r && y < m[1] + m[3] + r) {
      return false;
    }
  }
  return true;
}
// Todos conservan su espacio al caer. Solo la planificación de una persecución
// puede apuntar al centro del niño, el desplazamiento real nunca lo invade.
const separacion = 43.2;

function invade(q, p, x, y, objetivo) {
  return q !== p && q !== objetivo && !q.reto && (x - q.x) ** 2 + (y - q.y) ** 2 < separacion ** 2;
}

export function bloqueador(p, x, y, objetivo) {
  const primero = partida.jugadorOriginal || partida.heroe;
  if (invade(primero, p, x, y, objetivo)) {
    return primero;
  }
  for (let i = 0; i < extras.length; i++) {
    if (invade(extras[i], p, x, y, objetivo)) {
      return extras[i];
    }
  }
  for (let i = 0; i < vecinos.length; i++) {
    if (invade(vecinos[i], p, x, y, objetivo)) {
      return vecinos[i];
    }
  }
}

export function transitable(p, x, y, objetivo) {
  return (
    !(terreno.mundo?.agua && p?.tipo != null && dentroAgua(x, y)) &&
    libre(x, y, 18) &&
    !bloqueador(p, x, y, objetivo)
  );
}

export function mover(personaje, avanceX, avanceY) {
  const x = personaje.x + avanceX;
  const y = personaje.y + avanceY;
  if (transitable(personaje, x, personaje.y)) {
    personaje.x = x;
  }
  if (transitable(personaje, personaje.x, y)) {
    personaje.y = y;
  }
  if (avanceX) {
    personaje.dir = Math.sign(avanceX);
  }
  if (personaje.x === x && personaje.y === y) {
    return true;
  }
  // Deslizar al niño por el borde cuando empuja de lado a otro personaje.
  if (personaje === partida.heroe && (!avanceX || !avanceY)) {
    const q = bloqueador(personaje, x, y);
    if (q) {
      const a = personaje.x - q.x;
      const b = personaje.y - q.y;
      const giro = Math.sign(a * avanceY - b * avanceX);
      const k = (giro * Math.hypot(avanceX, avanceY)) / separacion;
      const nx = personaje.x - b * k;
      const ny = personaje.y + a * k;
      if (transitable(personaje, nx, ny)) {
        personaje.x = nx;
        personaje.y = ny;
      }
    }
  }
  return false;
}
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function visible(origen, destino) {
  const d = distancia(origen, destino);
  for (let i = 8; i < d; i += 8) {
    if (
      !libre(
        origen.x + ((destino.x - origen.x) * i) / d,
        origen.y + ((destino.y - origen.y) * i) / d,
        6,
      )
    ) {
      return false;
    }
  }
  return true;
}
export { distancia, separacion, rumbos };
