import type { SesionJuego } from '../motor/sesion.ts';
import { ajustes } from '../base/parametros.js';
import { equipo, policia, posicion } from './equipo.ts';
import { crearJugador } from '../motor/estado.ts';
import type { Jugador } from '../motor/entidades.ts';
import { prepararMision } from './eventos.js';
import { reaparecer } from './vidas.js';

/** Aplica las mismas reglas de cupo y aparición con transporte real o simulado. */
export function admitir(
  sesion: SesionJuego,
  o: { nombre: string; perfil: number; curso?: string; traje?: number },
) {
  if (
    !['juego', 'puerta'].includes(sesion.partida.modo) ||
    equipo(sesion).length >= ajustes.participantes.maximo ||
    equipo(sesion).some((q: Jugador) => policia(q) && o.perfil === 4)
  ) {
    return null;
  }
  const numero = [2, 3, 4].find((i) => !sesion.extras.some((q) => q.numero === i));
  if (!numero) return null;
  const p = crearJugador(numero, o.nombre, o.perfil);
  p.vidas = ajustes.participantes.vidasIniciales;
  p.escudo = ajustes.participantes.segundosEscudo;
  prepararMision(sesion, p, o);
  posicion(sesion, p);
  sesion.entidades.identificar(p);
  sesion.extras.push(p);
  if (sesion.partida.competitivo) {
    reaparecer(sesion, p);
  }
  return p;
}

export const nombreValido = (nombre: unknown) =>
  typeof nombre === 'string' && /^[\p{L}][\p{L}\p{M} '’\-]{0,15}$/u.test(nombre);

export function retirar(sesion: SesionJuego, p: Jugador) {
  const { extras, nubes } = sesion;
  for (const q of equipo(sesion)) if (q.causante === p.numero) q.causante = null;
  const indice = extras.indexOf(p);
  if (indice >= 0) extras.splice(indice, 1);
  for (let i = nubes.length - 1; i >= 0; i--) if (nubes[i].autor === p.numero) nubes.splice(i, 1);
}
