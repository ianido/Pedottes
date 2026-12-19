import { ruta } from '../mundo/rutas.js';
import { mover, distancia } from '../mundo/colisiones.js';
import { calmar } from './vecinos.js';

// Un vecino y un jefe lanzador comparten el aviso y el disparo. Cada uno decide su recarga y sonido.
export function avanzarAtaque(sesion, actor, dt) {
  if (!actor.objetivo) return false;
  actor.aviso -= dt;
  if (actor.aviso > 0) return false;
  sesion.nubes.push(actor.objetivo);
  actor.objetivo = null;
  return true;
}

export function velocidadPersecucion(actor) {
  return actor.patines ? 236 : actor.jefe ? 182 : 153;
}

// El contacto lo resuelve el llamador. La ruta vale igual para una mascota o un policía.
export function seguirRuta(sesion, perseguidor, blanco, dt, velocidad) {
  // Se vuelve a buscar el camino cuando cambia la posición del niño.
  perseguidor.recalcular -= dt;
  if (perseguidor.recalcular <= 0) {
    perseguidor.pasos = ruta(sesion, perseguidor, blanco, 24);
    perseguidor.recalcular = 0.34;
  }
  const a = perseguidor.pasos.at(-1);
  if (!a) {
    return;
  }
  const l = distancia(a, perseguidor);
  const s = velocidad * dt;
  const k = Math.min(1, s / l);
  if (!mover(sesion, perseguidor, (a.x - perseguidor.x) * k, (a.y - perseguidor.y) * k)) {
    perseguidor.pasos = [];
    return;
  }
  if (l <= s) {
    perseguidor.pasos.pop();
  }
}

export function reaccionarAlImpacto(vecino) {
  vecino.objetivo = null;
  vecino.enojo = vecino.tipo < 2;
  if (vecino.tipo === 3 || vecino.tipo === 4) {
    vecino.mordida = 0;
    if (vecino.caza) {
      calmar(vecino);
    } else if (++vecino.toques >= 2) {
      vecino.caza = true;
      vecino.alerta = 1.2;
    }
  }
}
