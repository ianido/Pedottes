import type { SesionJuego } from '../motor/sesion.ts';
import type { Jugador, Vecino, Posicion } from '../motor/entidades.ts';
/** Identidad, aparición inicial y selección de participantes. */

import { nivelActual } from '../motor/catalogo.ts';
import { ajustes } from '../base/parametros.ts';
import { tierra } from '../mundo/agua.ts';
import { transitable, distancia } from '../mundo/colisiones.ts';

const perfiles = ['Nico', 'Luna', 'Leo', 'Rosa', 'Policía'];
const finalistas = [
  [260, 480],
  [804, 235],
  [1260, 525],
  [616, 705],
  [904, 535],
  [1330, 810],
];
const equipo = (sesion: SesionJuego) => [sesion.partida.heroe, ...sesion.extras];
const jefes = (sesion: SesionJuego) => sesion.vecinos.filter((p) => p.jefe);
const policia = (p: Pick<Jugador, 'perfil'>) => p.perfil === 4;

export function posicion(sesion: SesionJuego, jugador: Posicion) {
  const lugares = [
    [1130, 450],
    [1380, 355],
    [936, 475],
    [665, 535],
    [325, 320],
  ];
  for (const [x, y] of lugares) {
    if (tierra(sesion, x, y) && transitable(sesion, jugador, x, y)) {
      Object.assign(jugador, {
        x,
        y,
      });
      return;
    }
  }
  for (let y = 150; y < 870; y += 52) {
    for (let x = 80; x < 1500; x += 52) {
      if (tierra(sesion, x, y) && transitable(sesion, jugador, x, y)) {
        Object.assign(jugador, {
          x,
          y,
        });
        return;
      }
    }
  }
}

export function prepararEquipo(sesion: SesionJuego) {
  sesion.riesgos.turno = 0;
  sesion.riesgos.ola = 0;
  sesion.controlesLocales.respuesta = sesion.controlesLocales.errorReto = '';
  Object.assign(sesion.partida.heroe, {
    perfil: sesion.partida.perfil,
    nombre: sesion.partida.jugador,
    numero: sesion.servidor ? sesion.partida.heroe.numero : 1,
    reto: null,
  });
  for (const p of equipo(sesion)) {
    if (!sesion.partida.sala) {
      p.tantos = 0;
      p.aciertos = 0;
    }
    p.causante = p.aparicion = p.donacion = null;
    p.mov = null;
    p.patin = null;
  }
  const nivel = nivelActual(sesion);
  if (nivel.generador !== 'fijo')
    Object.assign(
      sesion.partida.heroe,
      nivel.tema === 'parque' ? { x: 330, y: 785 } : { x: 110, y: 805 },
    );
  if (nivel.plano === 4) Object.assign(sesion.partida.heroe, { x: 780, y: 810 });
  if (nivel.plano === 3) Object.assign(sesion.partida.heroe, { x: 758, y: 790 });
  for (const p of sesion.extras) {
    posicion(sesion, p);
    Object.assign(p, {
      d: 0,
      reto: null,
      escudo: ajustes.participantes.segundosEscudo,
      espera: 0,
    });
  }
}

export function masCercano(sesion: SesionJuego, p: Posicion) {
  return equipo(sesion)
    .filter((q) => !q.reto && (!policia(q) || equipo(sesion).length === 1))
    .sort((a, b) => distancia(a, p) - distancia(b, p))[0];
}
const crearVecinos = (sesion: SesionJuego, lista: number[][]): Vecino[] =>
  lista.map(([x, y], tipo) => ({
    x,
    y,
    tipo,
    d: 0,
    rumbo: tipo % 4,
    cambio: 1 + sesion.azar(),
    dir: 1,
    enojo: false,
    objetivo: null,
    toques: 0,
    caza: false,
    alerta: 0,
    recalcular: 0,
    pasos: [],
    mordida: 0,
    entrada: 0,
    mira: 0,
    pelea: 0,
    aviso: 0,
    brillo: -10,
  }));

export { policia, perfiles, equipo, jefes, crearVecinos, finalistas };

/** Las variantes de jefe comparten la parte móvil sin consumir números aleatorios. */
export function crearJefe(
  datos: Pick<Vecino, 'x' | 'y' | 'dir' | 'entrada' | 'alerta' | 'brillo'> & Partial<Vecino>,
): Vecino {
  return {
    tipo: 6,
    jefe: true,
    d: 0,
    pasos: [],
    recalcular: 0,
    rumbo: 0,
    cambio: 0,
    caza: false,
    enojo: false,
    objetivo: null,
    mordida: 0,
    toques: 0,
    aviso: 0,
    pelea: 0,
    mira: 0,
    ...datos,
  };
}
