/** Límites, obstáculos, cuerpos y línea de visión. */
import { dentroAgua } from './agua.ts';

const rumbos = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

export function libre(sesion, x, y, r) {
  if (!(x >= 30 + r && x <= 1530 - r && y >= 110 + r && y <= 900 - r)) {
    return false;
  }
  for (let i = 0; i < sesion.terreno.muebles.length; i++) {
    const m = sesion.terreno.muebles[i];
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

export function bloqueador(sesion, p, x, y, objetivo) {
  const primero = sesion.partida.heroe;
  if (invade(primero, p, x, y, objetivo)) {
    return primero;
  }
  for (let i = 0; i < sesion.extras.length; i++) {
    if (invade(sesion.extras[i], p, x, y, objetivo)) {
      return sesion.extras[i];
    }
  }
  for (let i = 0; i < sesion.vecinos.length; i++) {
    if (invade(sesion.vecinos[i], p, x, y, objetivo)) {
      return sesion.vecinos[i];
    }
  }
}

export function transitable(sesion, p, x, y, objetivo) {
  return (
    !(
      sesion.terreno.mundo?.agua &&
      p?.tipo != null &&
      !p.componentes?.natacion &&
      dentroAgua(sesion, x, y)
    ) &&
    libre(sesion, x, y, 18) &&
    !bloqueador(sesion, p, x, y, objetivo)
  );
}

export function mover(sesion, personaje, avanceX, avanceY) {
  const x = personaje.x + avanceX;
  const y = personaje.y + avanceY;
  if (transitable(sesion, personaje, x, personaje.y)) {
    personaje.x = x;
  }
  if (transitable(sesion, personaje, personaje.x, y)) {
    personaje.y = y;
  }
  if (avanceX) {
    personaje.dir = Math.sign(avanceX);
  }
  if (personaje.x === x && personaje.y === y) {
    return true;
  }
  // Deslizar al niño por el borde cuando empuja de lado a otro personaje.
  if (personaje === sesion.partida.heroe && (!avanceX || !avanceY)) {
    const q = bloqueador(sesion, personaje, x, y);
    if (q) {
      const a = personaje.x - q.x;
      const b = personaje.y - q.y;
      const giro = Math.sign(a * avanceY - b * avanceX);
      const k = (giro * Math.hypot(avanceX, avanceY)) / separacion;
      const nx = personaje.x - b * k;
      const ny = personaje.y + a * k;
      if (transitable(sesion, personaje, nx, ny)) {
        personaje.x = nx;
        personaje.y = ny;
      }
    }
  }
  return false;
}
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function visible(sesion, origen, destino) {
  const d = distancia(origen, destino);
  for (let i = 8; i < d; i += 8) {
    if (
      !libre(
        sesion,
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
