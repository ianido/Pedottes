/** Distribución de muebles y gestión de los interruptores. */

import { nivelActual } from '../motor/catalogo.ts';
import { parque, feria, ala } from './planos.js';
import { datos } from '../base/parametros.js';
import { libre, distancia } from './colisiones.js';
import { activo } from '../juego/actividad.js';

export function colocar(sesion, sitios) {
  sesion.terreno.muebles = sesion.terreno.mundo
    ? sesion.terreno.mundo.objetos.map((a) => a.slice(0, 4))
    : nivelActual(sesion).plano === 4
      ? parque.map((rectangulo) => rectangulo.slice())
      : nivelActual(sesion).plano === 3
        ? feria.map((rectangulo) => rectangulo.slice())
        : [datos.muebles, datos.Arcade, datos.Taller][nivelActual(sesion).plano]
            .map(([x, y, w, h], i) =>
              nivelActual(sesion).plano === 2 && i === 0
                ? [x, y, w, h]
                : [x + w * 0.05, y + h * 0.05, w * 0.9, h * 0.9],
            )
            .concat(ala.map((rectangulo) => rectangulo.slice()));
  sesion.terreno.muebles.push([1380, 110, 150, 120]);
  sesion.terreno.ventiladores = (sesion.terreno.mundo?.aire ? [] : sitios).map(([x, y, dir]) => {
    sesion.terreno.muebles.push([x - 23.4, y - 23.4, 46.8, 46.8]);
    return {
      x,
      y,
      dir,
      activo: true,
      angulo: 0,
      visitante: null,
      largo: 322,
    };
  });
  // La corriente se corta al llegar al primer mueble o pared.
  for (const f of sesion.terreno.ventiladores) {
    for (let d = 24; d <= 348; d += 3) {
      if (!libre(sesion, f.x + f.dir * d, f.y, 0)) {
        f.largo = d - 23.4;
        break;
      }
    }
  }
}

export function distribuir(sesion) {
  if (sesion.terreno.mundo?.aire) {
    return colocar(sesion, []);
  }
  const opciones = sesion.terreno.mundo
    ? [
        [395, 389, 1],
        [980, 620, -1],
        [1122, 389, -1],
      ]
    : datos.Sitios[nivelActual(sesion).plano];
  const primero = opciones[Math.floor(sesion.azar() * opciones.length)];
  const otros = opciones.filter((a) => Math.hypot(a[0] - primero[0], a[1] - primero[1]) >= 290);
  const sitios = [primero];
  if (otros.length && sesion.azar() < 0.6) {
    sitios.push(otros[Math.floor(sesion.azar() * otros.length)]);
  }
  colocar(sesion, sitios);
}

export function cercano(sesion, p) {
  return sesion.terreno.ventiladores.length === 0
    ? null
    : sesion.terreno.ventiladores.reduce((a, b) => (distancia(p, a) < distancia(p, b) ? a : b));
}
const cerca = (sesion, p, f = cercano(sesion, p)) => !!f && distancia(p, f) <= 78;

export function tocar(sesion, p, fan = cercano(sesion, p)) {
  if (activo(sesion, 1) || p.reto || p.d || !cerca(sesion, p, fan)) {
    return;
  }
  fan.activo = !fan.activo;
  fan.visitante = null;
  sesion.eventos.emitir('eructo');
}
export { cerca };
