import type { SesionJuego } from '../motor/sesion.ts';
// El borde de la elipse se comparte entre dibujo, física, predicción y reapariciones.
const lago = {
  x: 778,
  y: 501,
  rx: 322,
  ry: 190,
};
export const lagoActual = (s: SesionJuego) => s.terreno.mundo?.lago ?? lago;
export function dentroAgua(sesion: SesionJuego, x: number, y: number, margen = 0) {
  const lago = lagoActual(sesion);
  const extra = sesion.terreno.clima?.crecida || 0;
  return (
    ((x - lago.x) / (lago.rx + margen + 78 * extra)) ** 2 +
      ((y - lago.y) / (lago.ry + margen + 58 * extra)) ** 2 <=
    1
  );
}
const enLago = (sesion: SesionJuego, p: { x: number; y: number }) =>
  !!sesion.terreno.mundo?.agua && sesion.partida.modo !== 'mini' && dentroAgua(sesion, p.x, p.y);
const tierra = (sesion: SesionJuego, x: number, y: number) =>
  !sesion.terreno.mundo?.agua || !dentroAgua(sesion, x, y, 42);
export { enLago, lago, tierra };
