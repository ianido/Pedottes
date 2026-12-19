import type { Posicion, Vecino } from '../src/motor/entidades.ts';
import type { SesionJuego } from '../src/motor/sesion.ts';
import { crearVecinos, equipo } from '../src/juego/equipo.ts';
import { colocar } from '../src/mundo/ventiladores.js';
import { nuevaAventura } from '../src/juego/eventos.js';
import { girarViento } from '../src/mundo/clima.js';

export const medidas = {
  arbol: [62, 58],
  banco: [142, 58],
  muro: [200, 44],
  caja: [74, 74],
  lago: [644, 380],
  perro: [48, 48],
  gato: [48, 48],
  persona: [48, 48],
  policia: [48, 48],
  inicio: [48, 48],
  puerta: [44, 110],
} as const;
export type Pieza = Posicion & { tipo: keyof typeof medidas };
export type Plano = { version: 1; exterior: boolean; riesgos: string[]; piezas: Pieza[] };
export const ejemplo: Plano = {
  version: 1,
  exterior: true,
  riesgos: ['lluvia', 'sismo', 'ciclon'],
  piezas: [
    { tipo: 'inicio', x: 130, y: 780 },
    { tipo: 'puerta', x: 1500, y: 720 },
    { tipo: 'persona', x: 365, y: 265 },
    { tipo: 'persona', x: 1070, y: 790 },
    { tipo: 'perro', x: 1280, y: 500 },
    { tipo: 'gato', x: 720, y: 210 },
    { tipo: 'lago', x: 780, y: 510 },
    { tipo: 'arbol', x: 180, y: 340 },
    { tipo: 'arbol', x: 1230, y: 310 },
    { tipo: 'banco', x: 320, y: 600 },
  ],
};
const solido = (p: Pieza) => ['arbol', 'muro', 'caja', 'banco'].includes(p.tipo);
const carcel = { x: 1455, y: 170 };
function ocupa(p: Pieza, x: number, y: number, r: number) {
  const [w, h] = medidas[p.tipo];
  return p.tipo === 'lago'
    ? ((x - p.x) / (w / 2 + r)) ** 2 + ((y - p.y) / (h / 2 + r)) ** 2 <= 1
    : Math.abs(x - p.x) < w / 2 + r && Math.abs(y - p.y) < h / 2 + r;
}
// Una rejilla de 20 px, dilatada más que el radio físico, comprueba rutas por tierra firme.
export function validar(plano: Plano) {
  if (
    !plano ||
    plano.version !== 1 ||
    typeof plano.exterior !== 'boolean' ||
    !Array.isArray(plano.piezas) ||
    plano.piezas.length > 70 ||
    !Array.isArray(plano.riesgos)
  )
    throw Error('Formato de plano inválido');
  const permitidos = plano.exterior ? ['sismo', 'lluvia', 'ciclon', 'ovni'] : ['sismo'];
  if (plano.riesgos.some((r) => !permitidos.includes(r)))
    throw Error('Peligro incompatible con el entorno');
  const piezas = plano.piezas;
  for (const p of piezas) {
    if (
      !p ||
      typeof p.tipo !== 'string' ||
      !Object.hasOwn(medidas, p.tipo) ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.y)
    )
      throw Error('Pieza inválida');
    const [w, h] = medidas[p.tipo];
    if (
      p.x - w / 2 < 30 ||
      p.x + w / 2 > 1530 ||
      p.y - h / 2 < 110 ||
      p.y + h / 2 > 900 ||
      (Math.abs(p.x - carcel.x) < 75 + w / 2 && Math.abs(p.y - carcel.y) < 60 + h / 2)
    )
      throw Error('Fuera del terreno o sobre la cárcel · ' + p.tipo);
    if (p.tipo === 'puerta' && p.x !== 1500) throw Error('La puerta debe ir a la derecha');
  }
  const total = (tipo: Pieza['tipo']) => piezas.filter((p) => p.tipo === tipo).length;
  if (total('inicio') !== 1 || total('puerta') !== 1)
    throw Error('Se necesita un inicio y una puerta');
  if (total('lago') > Number(plano.exterior)) throw Error('Solo se admite un lago al aire libre');
  const obstaculos = piezas.filter((p) => solido(p) || p.tipo === 'lago');
  const destinos = piezas.filter((p) => !obstaculos.includes(p));
  if (!total('persona') && !total('gato') && !total('perro'))
    throw Error('Agrega un vecino o una mascota');
  for (const [i, p] of piezas.entries()) {
    const [w, h] = medidas[p.tipo];
    for (const q of piezas.slice(i + 1)) {
      const [a, b] = medidas[q.tipo];
      if (Math.abs(p.x - q.x) < (w + a) / 2 && Math.abs(p.y - q.y) < (h + b) / 2)
        throw Error('Se superponen ' + p.tipo + ' y ' + q.tipo);
    }
  }
  const inicio = destinos.find((p) => p.tipo === 'inicio')!;
  const clave = (p: Posicion) => Math.round(p.y / 20) * 100 + Math.round(p.x / 20);
  const vistos = new Set<number>(),
    cola = [clave(inicio)];
  for (let i = 0; i < cola.length; i++) {
    const k = cola[i],
      x = (k % 100) * 20,
      y = Math.floor(k / 100) * 20;
    if (
      vistos.has(k) ||
      x < 60 ||
      x > 1500 ||
      y < 140 ||
      y > 880 ||
      (x >= 1360 && y <= 250) ||
      obstaculos.some((p) => ocupa(p, x, y, 24))
    )
      continue;
    vistos.add(k);
    cola.push(k + 1, k - 1, k + 100, k - 100);
  }
  for (const p of destinos)
    if (!vistos.has(clave(p))) throw Error('Sin ruta por tierra hasta ' + p.tipo);
  return plano;
}

export function instalar(s: SesionJuego, plano: Plano) {
  validar(plano);
  const piezas = plano.piezas;
  const agua = piezas.find((p) => p.tipo === 'lago');
  const mundo = {
    tema: 'taller',
    nombre: 'MI ESCENARIO',
    aire: plano.exterior,
    agua: !!agua,
    lago: agua && { x: agua.x, y: agua.y, rx: 322, ry: 190 },
    salida: piezas.find((p) => p.tipo === 'puerta')!.y,
    riesgos: plano.riesgos,
    carga: ['rama', 'banco', 'caja'],
    objetos: piezas.filter(solido).map((p) => {
      const [w, h] = medidas[p.tipo];
      return [p.x - w / 2, p.y - h / 2, w, h, p.tipo];
    }),
  };
  Object.assign(s.terreno, {
    mundo,
    clima: {
      reloj: 0,
      proximo: 7,
      proximoGiro: 10,
      ciclo: 0,
      volando: [],
      quitados: [],
      crecida: 0,
    },
  });
  if (mundo.aire) girarViento(s);
  colocar(s, []);
  const inicio = piezas.find((p) => p.tipo === 'inicio')!;
  Object.assign(s.partida.heroe, { x: inicio.x, y: inicio.y });
  const roles = { perro: 3, gato: 4, persona: 0, policia: 6 };
  const actores = piezas.filter((p) => Object.hasOwn(roles, p.tipo));
  const vecinos: Vecino[] = crearVecinos(
    s,
    actores.map((p) => [p.x, p.y]),
  );
  vecinos.forEach((v, i) => {
    v.tipo = roles[actores[i].tipo as keyof typeof roles];
    if (v.tipo === 6) Object.assign(v, { agente: true, jefe: true, entrada: 0.5 });
    s.entidades.identificar(v);
  });
  s.vecinos.splice(0, s.vecinos.length, ...vecinos);
  nuevaAventura(s);
}
export function jugadores(s: SesionJuego) {
  return equipo(s) as import('../src/motor/entidades.ts').Jugador[];
}
