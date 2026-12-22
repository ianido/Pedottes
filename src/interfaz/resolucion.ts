/** Resolución física adaptativa de la feria. No modifica las coordenadas de colisión. */

import { partida, terreno } from './sesion.ts';
import { canvas, g } from '../base/pantalla.ts';
// Solo cambia el detalle local. Dos segundos lentos para bajar la resolución,
// ocho fluidos por escalón para recuperarla sin saltos continuos.
let limiteFeria = 10;
let lentos = 0;
let fluidos = 0;

export function rendimientoFeria(fps: number, lapso: number) {
  if (partida.sala !== 3 || partida.modo !== 'juego' || document.hidden || lapso > 1500) {
    lentos = fluidos = 0;
    return;
  }
  lentos = fps < 40 ? lentos + 1 : 0;
  fluidos = fps >= 55 ? fluidos + 1 : 0;
  if (lentos >= 2) {
    limiteFeria = Math.max(6, canvas.width / 156 - 2);
    lentos = 0;
  } else if (fluidos >= 8) {
    limiteFeria = Math.min(10, limiteFeria + 1);
    fluidos = 0;
  }
}

export function ajustarLienzo() {
  // Mantener las coordenadas del mundo y del puntero en 1560 × 1000.
  const feriaActiva = partida.sala === 3 && partida.modo !== 'inicio';
  let escala = 1;
  if (feriaActiva) {
    const tam =
      Math.min(window.innerWidth / 1560, window.innerHeight / 1000) *
      (window.devicePixelRatio || 1);
    escala = Math.min(limiteFeria, Math.max(6, Math.ceil(tam * 10))) / 10;
  } else {
    limiteFeria = 10;
    lentos = fluidos = 0;
  }
  if (partida.modo === 'inicio' || terreno.fondoFijo?.sala !== partida.sala)
    terreno.fondoFijo = null;
  if (canvas.width === 1560 * escala) {
    return;
  }
  terreno.fondoFijo = null;
  canvas.width = 1560 * escala;
  canvas.height = 1000 * escala;
  g.setTransform(escala, 0, 0, escala, 0, 0);
}
