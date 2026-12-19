/** Única instancia de esta pestaña. El motor no importa este módulo. */
import { SesionJuego } from '../motor/sesion.ts';
import { EstadoSonidoLocal, EstadoInterfazLocal } from '../base/estado.ts';
export const teclas = new Set<string>();
export const sesion = new SesionJuego();
export const {
  partida,
  terreno,
  riesgos,
  enlace,
  controlesLocales,
  premios,

  nubes,
  vecinos,
  extras,
  historial,
} = sesion;
export const sonidoLocal = new EstadoSonidoLocal();
export const interfazLocal = new EstadoInterfazLocal();
