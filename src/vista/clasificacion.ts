import type { Jugador } from '../motor/entidades.ts';

export function puntosSala(p: Jugador) {
  return p.ficha.puntos + p.ficha.bono;
}

/** El orden de equipo() depende del navegador. Desempatar solo la posición
 * visual por número de jugador y entregar la misma medalla a los empatados. */
export function clasificacion(jugadores: Jugador[], final: boolean) {
  const valor = (p: Jugador) => (final ? p.tantos : puntosSala(p));
  const orden = [...jugadores].sort((a, b) => valor(b) - valor(a) || a.numero - b.numero);
  return orden.map((jugador) => ({
    jugador,
    puntos: valor(jugador),
    lugar: 1 + orden.findIndex((p) => valor(p) === valor(jugador)),
  }));
}
