import type { Jugador, Vecino, Nube } from '../motor/entidades.ts';
import type { SesionJuego } from '../motor/sesion.ts';
/** Estadísticas por participante, bonificaciones y cuenta atrás entre salas. */

import { iniciarCierre } from './transiciones.ts';
import { equipo } from './equipo.ts';
import { avanceMision } from './eventos.ts';
import { bonificacion } from './estadisticas.ts';
import { sumar } from './vidas.ts';
export function registrarImpacto(sesion: SesionJuego, n: Nube, blanco: Jugador | Vecino) {
  const autor = equipo(sesion).find((p) => p.numero === n.autor);
  const f = autor?.ficha;
  if (!f) {
    return;
  }
  if (!n.legendario) {
    autor.carga = Math.min(5, (autor.carga || 0) + 1);
  }
  if (!n.acerto) {
    f.aciertos++;
    n.acerto = true;
  }
  if ('tipo' in blanco && blanco.tipo < 3) {
    f.gente++;
  }
  if ('tipo' in blanco && blanco.tipo === 3) {
    f.gatos++;
  }
  if ('tipo' in blanco && blanco.tipo === 4) {
    f.perros++;
  }
  avanceMision(sesion, autor, n);
}
// El anfitrión comparte el instante inicial. Solo el dibujo interpola los puntos.
const duracionConteo = 1.85;
export const esperaResumen = 5;

export function relojResumen(sesion: SesionJuego) {
  const edad =
    sesion.partida.modo === 'resumen'
      ? Math.max(0, sesion.partida.tiempo - sesion.partida.inicioResumen)
      : duracionConteo;
  const faltan = Math.max(0, duracionConteo + esperaResumen - edad - 1e-8);
  return {
    edad,
    contando: edad + 1e-8 < duracionConteo,
    segundos: Math.ceil(faltan),
    faltan,
  };
}

export function puedeAvanzar(sesion: SesionJuego) {
  return (
    sesion.partida.modo === 'resumen' &&
    !sesion.enlace.invitado &&
    relojResumen(sesion).segundos === 0
  );
}

export function cerrarSala(sesion: SesionJuego, fin: string) {
  if (!iniciarCierre(sesion, fin)) return;
  for (const p of equipo(sesion)) {
    const f = p.ficha;
    avanceMision(sesion, p);
    f.bono = bonificacion(f) + (p.hecha ? 30 : 0);
    p.tantos += f.bono;
    if (fin === 'resumen') {
      sumar(sesion, f.bono);
    } else {
      sesion.partida.puntos += f.bono;
    }
  }
}

export { bonificacion, nuevaFicha, precision } from './estadisticas.ts';
