import type { SesionJuego } from '../motor/sesion.ts';
import { ajustes } from '../base/parametros.ts';
import { equipo, policia, posicion } from './equipo.ts';
import { crearJugador } from '../motor/estado.ts';
import type { Jugador } from '../motor/entidades.ts';
import { prepararMision } from './eventos.ts';
import { reaparecer } from './vidas.ts';

/** Aplica las mismas reglas de cupo y aparición con transporte real o simulado. */
export function admitir(
  sesion: SesionJuego,
  o: { nombre: string; perfil: number; curso?: string; traje?: number },
) {
  if (
    !['juego', 'puerta'].includes(sesion.partida.modo) ||
    equipo(sesion).length >= sesion.capacidad ||
    equipo(sesion).some((q: Jugador) => policia(q) && o.perfil === 4)
  ) {
    return null;
  }
  const grupo = equipo(sesion);
  let numero = 1;
  while (grupo.some((p) => p.numero === numero)) numero++;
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
  // En el piloto todos usan un canal. Si se va el primero, su sustituto
  // conserva su propio número, inventario, controles y recarga.
  if (sesion.servidor && p === sesion.partida.heroe && extras.length) {
    const relevo = extras.shift()!;
    sesion.partida.heroe = relevo;
    sesion.partida.jugador = relevo.nombre;
    sesion.partida.perfil = relevo.perfil;
    sesion.partida.recarga = relevo.espera;
    sesion.riesgos.patin = relevo.patin ?? null;
  }
  const mini = sesion.partida.aventura.mini;
  if (mini?.portador === p.numero) mini.portador = sesion.partida.heroe.numero;
  const indice = extras.indexOf(p);
  if (indice >= 0) extras.splice(indice, 1);
  for (let i = nubes.length - 1; i >= 0; i--) if (nubes[i].autor === p.numero) nubes.splice(i, 1);
}
