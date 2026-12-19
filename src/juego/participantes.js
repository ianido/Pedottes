import { ajustes } from '../base/parametros.js';
import { equipo, policia, posicion } from './equipo.js';
import { nuevaFicha } from './resumen.js';
import { prepararMision } from './eventos.js';
import { reaparecer } from './vidas.js';

/** Aplica las mismas reglas de cupo y aparición con transporte real o simulado. */
export function admitir(sesion, o) {
  if (
    !['juego', 'puerta'].includes(sesion.partida.modo) ||
    equipo(sesion).length >= ajustes.participantes.maximo ||
    equipo(sesion).some((q) => policia(q) && o.perfil === 4)
  ) {
    return null;
  }
  const p = {
    ficha: nuevaFicha(),
    vidas: ajustes.participantes.vidasIniciales,
    recuperando: false,
    nombre: o.nombre,
    tantos: 0,
    aciertos: 0,
    perfil: o.perfil,
    numero: [2, 3, 4].find((i) => !sesion.extras.some((q) => q.numero === i)),
    d: 0,
    escudo: ajustes.participantes.segundosEscudo,
    dir: 1,
    espera: 0,
  };
  prepararMision(sesion, p, o);
  posicion(sesion, p);
  sesion.extras.push(p);
  if (sesion.partida.competitivo) {
    reaparecer(sesion, p);
  }
  return p;
}

export const nombreValido = (nombre) =>
  typeof nombre === 'string' && /^[\p{L}][\p{L}\p{M} '’\-]{0,15}$/u.test(nombre);
