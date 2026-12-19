import type { SesionJuego } from '../motor/sesion.ts';
// Cierre común. La derrota termina sin calcular los bonos del resumen.
export function iniciarCierre(sesion: SesionJuego, fin: string) {
  if (sesion.partida.modo !== 'puerta' && sesion.partida.modo !== 'juego') {
    return false;
  }
  if (fin === 'resumen') {
    sesion.partida.inicioResumen = sesion.partida.tiempo;
  }
  sesion.partida.modo = fin;
  sesion.eventos.emitir('limpiarEntrada');
  sesion.eventos.emitir('finMusica');
  if (fin === 'derrota') {
    sesion.partida.inicioConfeti = -10;
    sesion.eventos.emitir('derrota');
    return false;
  }
  return true;
}
