import { ajustes, Premio } from '../base/parametros.js';
import { nivelActual } from '../motor/catalogo.ts';
import type { SesionJuego } from '../motor/sesion.ts';
import type { Jugador } from '../motor/entidades.ts';

export interface ModalidadJuego {
  nombre: 'individual' | 'cooperativo' | 'competitivo';
  duelo: boolean;
  donar: boolean;
  meta(s: SesionJuego): number;
  puntos(duelo: boolean): number;
  salida(grupo: Jugador[], altura?: number): boolean;
  sinVidas(grupo: Jugador[]): 'reintento' | 'derrota' | 'recuperar';
  terminar(s: SesionJuego, dt: number): boolean;
}
export const enSalida = (p: Jugador) => enUmbral(p, 722);
const enUmbral = (p: Jugador, altura: number) =>
  !p.d && !p.reto && p.x >= 1360 && Math.abs(p.y - altura) <= 82;
const individual: ModalidadJuego = {
  nombre: 'individual',
  duelo: false,
  donar: false,
  meta: (s) => nivelActual(s).meta,
  puntos: () => Premio,
  salida: (grupo, altura = 722) =>
    !grupo.some((p) => p.recuperando) &&
    grupo.some((p) => !p.d && !p.reto && p.x >= 1498 && Math.abs(p.y - altura) < 58),
  sinVidas: () => 'reintento',
  terminar(s) {
    return s.partida.impactos >= this.meta(s);
  },
};
const cooperativo: ModalidadJuego = {
  ...individual,
  nombre: 'cooperativo',
  donar: true,
  meta: (s) => nivelActual(s).meta * ajustes.balance.factorCooperativo,
  sinVidas: (grupo) =>
    grupo.length > 1 && grupo.every((p) => p.vidas <= 0) ? 'derrota' : 'recuperar',
};
const competitivo: ModalidadJuego = {
  ...cooperativo,
  nombre: 'competitivo',
  duelo: true,
  meta: individual.meta,
  puntos: (duelo) => Premio * (duelo ? ajustes.puntuacion.factorDuelo : 1),
  salida: (grupo, altura = 722) => grupo.every((p) => enUmbral(p, altura)),
  terminar({ partida }, dt) {
    partida.restante = Math.max(0, partida.restante - dt);
    if (partida.restante >= 1e-8) return false;
    partida.restante = 0;
    return true;
  },
};
export function modalidad(s: SesionJuego) {
  return s.partida.competitivo ? competitivo : s.enlace.codigo ? cooperativo : individual;
}
