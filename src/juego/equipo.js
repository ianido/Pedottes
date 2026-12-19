/** Identidad, aparición inicial y contexto temporal del jugador que recibe una acción. */
import { partida, riesgos, controlesLocales } from '../base/estado.js';
import { tierra } from '../mundo/lago.js';
import { transitable, distancia } from '../mundo/colisiones.js';
import { inicio } from '../base/recursos.js';
const perfiles = ['Nico', 'Luna', 'Leo', 'Rosa', 'Policía'];
const finalistas = [
  [260, 480],
  [804, 235],
  [1260, 525],
  [616, 705],
  [904, 535],
  [1330, 810],
];
const feria = [
  [150, 250, 180, 90],
  [360, 540, 140, 170],
  [666, 315, 185, 115],
  [980, 610, 240, 92],
  [1110, 180, 108, 148],
];
const ala = [
  [1060, 240, 145, 75],
  [1240, 529, 170, 88],
  [1030, 740, 120, 80],
];
const extras = [];
const equipo = () => [partida.jugadorOriginal || partida.heroe, ...extras];
const jefes = () => vecinos.filter((p) => p.jefe);
const policia = (p) => p.perfil === 4;

export function posicion(jugador) {
  const lugares = [
    [1130, 450],
    [1380, 355],
    [936, 475],
    [665, 535],
    [325, 320],
  ];
  for (const [x, y] of lugares) {
    if (tierra(x, y) && transitable(jugador, x, y)) {
      Object.assign(jugador, {
        x,
        y,
      });
      return;
    }
  }
  for (let y = 150; y < 870; y += 52) {
    for (let x = 80; x < 1500; x += 52) {
      if (tierra(x, y) && transitable(jugador, x, y)) {
        Object.assign(jugador, {
          x,
          y,
        });
        return;
      }
    }
  }
}

export function prepararEquipo() {
  riesgos.turno = 0;
  riesgos.ola = 0;
  controlesLocales.respuesta = controlesLocales.errorReto = '';
  Object.assign(partida.heroe, {
    perfil: partida.perfil,
    nombre: partida.jugador,
    numero: 1,
    reto: null,
  });
  for (const p of equipo()) {
    if (!partida.sala) {
      p.tantos = 0;
      p.aciertos = 0;
    }
    p.causante = p.aparicion = p.donacion = null;
    p.mov = null;
    p.patin = null;
  }
  if (partida.sala >= 6) {
    Object.assign(partida.heroe, {
      x: 110,
      y: 805,
    });
  }
  if (partida.sala === 5) {
    Object.assign(partida.heroe, {
      x: 330,
      y: 785,
    });
  }
  if (partida.sala === 4) {
    Object.assign(partida.heroe, {
      x: 780,
      y: 810,
    });
  }
  if (partida.sala === 3) {
    Object.assign(partida.heroe, {
      x: 758,
      y: 790,
    });
  }
  for (const p of extras) {
    posicion(p);
    Object.assign(p, {
      d: 0,
      reto: null,
      escudo: 2,
      espera: 0,
    });
  }
}

export function masCercano(p) {
  return equipo()
    .filter((q) => !q.reto && (!policia(q) || equipo().length === 1))
    .sort((a, b) => distancia(a, p) - distancia(b, p))[0];
}
/**
 * Ejecuta una acción síncrona desde la perspectiva de un invitado.
 * El anfitrión vuelve a ser el jugador activo incluso si la acción falla.
 * No anidar ni pasar funciones asíncronas.
 */
export function conJugador(jugador, accion) {
  if (jugador === partida.heroe) {
    return accion();
  }
  partida.jugadorOriginal = partida.heroe;
  const hielo = riesgos.patin;
  partida.heroe = jugador;
  riesgos.patin = jugador.patin || null;
  try {
    accion();
  } finally {
    jugador.patin = riesgos.patin;
    partida.heroe = partida.jugadorOriginal;
    partida.jugadorOriginal = null;
    riesgos.patin = hielo;
  }
}
const crearVecinos = (lista) =>
  lista.map(([x, y], tipo) => ({
    x,
    y,
    tipo,
    d: 0,
    rumbo: tipo % 4,
    cambio: 1 + Math.random(),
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
const vecinos = crearVecinos(inicio);
export { policia, extras, vecinos, perfiles, equipo, feria, ala, jefes, crearVecinos, finalistas };
