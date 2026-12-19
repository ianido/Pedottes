import type { SesionJuego } from '../motor/sesion.ts';
import { reducido } from '../audio/efectos.ts';
import { relojResumen } from '../juego/resumen.ts';

/** La animación respeta movimiento reducido sin cambiar el plazo de avance. */
export function faseResumen(sesion: SesionJuego) {
  const reloj = relojResumen(sesion);
  const { edad } = reloj;
  const curva = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 2;
  const base = curva(edad / 1.05);
  const bonus = curva((edad - 1.05) / 0.5);
  const pulso = reducido?.matches
    ? 0
    : Math.sin(Math.PI * Math.min(1, Math.max(0, (edad - 1.55) / 0.3)));
  return { ...reloj, base, bonus, pulso };
}
