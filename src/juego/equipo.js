/** Identidad, aparición inicial y contexto temporal del jugador que recibe una acción. */
import { tierra } from '../mundo/agua.js';
import { transitable, distancia } from '../mundo/colisiones.js';
const perfiles = ['Nico', 'Luna', 'Leo', 'Rosa', 'Policía'];
const finalistas = [
  [260, 480],
  [804, 235],
  [1260, 525],
  [616, 705],
  [904, 535],
  [1330, 810],
];
const equipo = (sesion) => [
  sesion.partida.jugadorOriginal || sesion.partida.heroe,
  ...sesion.extras,
];
const jefes = (sesion) => sesion.vecinos.filter((p) => p.jefe);
const policia = (p) => p.perfil === 4;

export function posicion(sesion, jugador) {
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

export function prepararEquipo(sesion) {
  sesion.riesgos.turno = 0;
  sesion.riesgos.ola = 0;
  sesion.controlesLocales.respuesta = sesion.controlesLocales.errorReto = '';
  Object.assign(sesion.partida.heroe, {
    perfil: sesion.partida.perfil,
    nombre: sesion.partida.jugador,
    numero: 1,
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
  if (sesion.partida.sala >= 6) {
    Object.assign(sesion.partida.heroe, {
      x: 110,
      y: 805,
    });
  }
  if (sesion.partida.sala === 5) {
    Object.assign(sesion.partida.heroe, {
      x: 330,
      y: 785,
    });
  }
  if (sesion.partida.sala === 4) {
    Object.assign(sesion.partida.heroe, {
      x: 780,
      y: 810,
    });
  }
  if (sesion.partida.sala === 3) {
    Object.assign(sesion.partida.heroe, {
      x: 758,
      y: 790,
    });
  }
  for (const p of sesion.extras) {
    posicion(sesion, p);
    Object.assign(p, {
      d: 0,
      reto: null,
      escudo: 2,
      espera: 0,
    });
  }
}

export function masCercano(sesion, p) {
  return equipo(sesion)
    .filter((q) => !q.reto && (!policia(q) || equipo(sesion).length === 1))
    .sort((a, b) => distancia(a, p) - distancia(b, p))[0];
}
/**
 * Ejecuta una acción síncrona desde la perspectiva de un invitado.
 * El anfitrión vuelve a ser el jugador activo incluso si la acción falla.
 * No anidar ni pasar funciones asíncronas.
 */
export function conJugador(sesion, jugador, accion) {
  if (jugador === sesion.partida.heroe) {
    return accion();
  }
  sesion.partida.jugadorOriginal = sesion.partida.heroe;
  const hielo = sesion.riesgos.patin;
  sesion.partida.heroe = jugador;
  sesion.riesgos.patin = jugador.patin || null;
  try {
    accion();
  } finally {
    jugador.patin = sesion.riesgos.patin;
    sesion.partida.heroe = sesion.partida.jugadorOriginal;
    sesion.partida.jugadorOriginal = null;
    sesion.riesgos.patin = hielo;
  }
}
const crearVecinos = (sesion, lista) =>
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
  }));

export { policia, perfiles, equipo, jefes, crearVecinos, finalistas };
