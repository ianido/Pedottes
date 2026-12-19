import type { SesionJuego } from './sesion';
import { avanzar } from '../juego/simulacion.js';

const PASO_FISICA = 0.01;

/** Mantiene el orden y el tamaño de los pasos tanto en el navegador como en Node. */
export function simularIntervalo(sesion: SesionJuego, segundos: number): void {
  if (!Number.isFinite(segundos) || segundos < 0)
    throw new RangeError('Intervalo de simulación inválido');
  while (segundos > 1e-12) {
    const paso = Math.min(segundos, PASO_FISICA);
    avanzar(sesion, paso);
    segundos -= paso;
  }
}
