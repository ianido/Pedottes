/** Distribución de muebles y gestión de los interruptores. */
import { terreno, partida } from '../base/estado.js';
import { parque } from './patinodromo.js';
import { feria, ala } from '../juego/equipo.js';
import { datos } from '../base/recursos.js';
import { libre, distancia } from './colisiones.js';
import { activo } from '../juego/eventos.js';
import { eructo } from '../audio/efectos.js';

export function colocar(sitios) {
  terreno.muebles = terreno.mundo
    ? terreno.mundo.objetos.map((a) => a.slice(0, 4))
    : partida.sala === 4
      ? parque.slice()
      : partida.sala === 3
        ? feria.slice()
        : [datos.muebles, datos.Arcade, datos.Taller][partida.sala]
            .map(([x, y, w, h], i) =>
              partida.sala === 2 && i === 0
                ? [x, y, w, h]
                : [x + w * 0.05, y + h * 0.05, w * 0.9, h * 0.9],
            )
            .concat(ala);
  terreno.muebles.push([1380, 110, 150, 120]);
  terreno.ventiladores = (terreno.mundo?.aire ? [] : sitios).map(([x, y, dir]) => {
    terreno.muebles.push([x - 23.4, y - 23.4, 46.8, 46.8]);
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
  for (const f of terreno.ventiladores) {
    for (let d = 24; d <= 348; d += 3) {
      if (!libre(f.x + f.dir * d, f.y, 0)) {
        f.largo = d - 23.4;
        break;
      }
    }
  }
}

export function distribuir() {
  if (terreno.mundo?.aire) {
    return colocar([]);
  }
  const opciones = terreno.mundo
    ? [
        [395, 389, 1],
        [980, 620, -1],
        [1122, 389, -1],
      ]
    : datos.Sitios[partida.sala];
  const primero = opciones[Math.floor(Math.random() * opciones.length)];
  const otros = opciones.filter((a) => Math.hypot(a[0] - primero[0], a[1] - primero[1]) >= 290);
  const sitios = [primero];
  if (otros.length && Math.random() < 0.6) {
    sitios.push(otros[Math.floor(Math.random() * otros.length)]);
  }
  colocar(sitios);
}

export function cercano(p) {
  return terreno.ventiladores.length === 0
    ? null
    : terreno.ventiladores.reduce((a, b) => (distancia(p, a) < distancia(p, b) ? a : b));
}
const cerca = (p, f = cercano(p)) => !!f && distancia(p, f) <= 78;

export function tocar(p, fan = cercano(p)) {
  if (activo(1) || p.reto || p.d || !cerca(p, fan)) {
    return;
  }
  fan.activo = !fan.activo;
  fan.visitante = null;
  eructo();
}
export { cerca };
